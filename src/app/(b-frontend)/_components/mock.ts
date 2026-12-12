import type { CampaignDraft, CampaignDraftInput, CreateCampaignInput, CreateCampaignResult, OrganizerOptions } from "@/lib/types";
import { festivals } from "./app/band";

// DATE DEMO, cu aceleași tipuri ca API-ul. Festivalurile și artiștii sunt fictivi, iar brandurile sunt doar exemple, nu parteneri.
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const brands = [...new Set(festivals.flatMap((f) => f.games.map((g) => g.brand)))];
export const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export async function organizerOptions(): Promise<OrganizerOptions> {
  return {
    events: festivals.map((f) => ({ id: f.prefix, name: f.name })),
    sponsors: brands.map((name) => ({ id: name.toLowerCase(), name })),
    campaigns: [],
  };
}

/** Șablon, nu AI: întrebările folosesc doar ce a scris organizatorul, deci nu inventează nimic. */
export function template({ eventName, artistName, sponsorName, rewardTitle }: CampaignDraftInput): CampaignDraft {
  const except = (all: string[], keep: string) => all.filter((x) => x !== keep);
  const q = (prompt: string, right: string, wrong: string[], at: number) => {
    const options = wrong.slice(0, 3);
    options.splice(at, 0, right);
    return { prompt, options, correctOptionIndex: at, points: 10 };
  };
  return {
    source: "fallback",
    name: `Provocarea ${sponsorName}`,
    description: `Cinci întrebări rapide pentru fanii ${artistName}.`,
    instructions: "Răspunde corect și ia-ți premiul de la stand.",
    rewardTitle: capital(rewardTitle),
    rewardScoreThreshold: 30,
    stageHeadline: `Scanează, joacă și câștigă la standul ${sponsorName}`,
    questions: [
      q("La ce festival ești acum?", eventName, [...except(festivals.map((f) => f.name), eventName), "La un picnic"], 1),
      q(`Ce poți câștiga la standul ${sponsorName}?`, capital(rewardTitle), ["Un bilet de tren", "O umbrelă", "Un abonament la sală"], 2),
      q("Ce brand a pregătit jocul?", sponsorName, except(brands, sponsorName), 0),
      q("Unde îți iei premiul?", `La standul ${sponsorName}`, ["La intrare", "Pe scenă", "Vine prin poștă"], 3),
      q("De câte ori poți folosi codul premiului?", "O singură dată", ["De două ori", "De cinci ori", "Oricât"], 1),
    ].map((x, i) => ({ ...x, position: i + 1 })),
  };
}

export async function draftCampaign(input: CampaignDraftInput): Promise<CampaignDraft> {
  await wait(1600);
  return template(input);
}

export async function createCampaign(input: CreateCampaignInput): Promise<CreateCampaignResult> {
  await wait(500);
  const campaignId = Math.random().toString(36).slice(2, 10); // randomUUID lipsește pe telefon fără HTTPS
  try {
    localStorage.setItem(`bopit.demo.${campaignId}`, JSON.stringify(input)); // o va citi pagina fanului, pe același dispozitiv
  } catch {}
  return { campaignId, status: "draft", joinUrl: `${location.origin}/c/${campaignId}` };
}

export async function activateCampaign(campaignId: string) {
  await wait(400);
  return { campaignId, status: "active" as const, joinUrl: `${location.origin}/c/${campaignId}` };
}
