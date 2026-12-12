import type { RedeemRewardInput, RedemptionResult } from "@/lib/types";
import { ApiError } from "./api-error";
import { readReward } from "./mock-campaign";
import { readCode } from "./mock-stands";

// DATE DEMO: ține locul lui POST /api/rewards/redeem. Codurile folosite se țin minte doar pe dispozitivul standului,
// deci două standuri nu știu unul de altul. Pe server, funcția SQL `redeem_reward` o face o singură dată pentru toți.

export const DEMO_PIN = "246810";
/** Pentru probă fără alt telefon, câte unul de fiecare rezultat. */
export const demoCodes = [
  { code: "DEMO-PROBA-BUN", label: "Cod bun" },
  { code: "DEMO-PROBA-18", label: "Premiu 18+" },
  { code: "DEMO-PROBA-EXPIRAT", label: "Expirat" },
  { code: "SW-4821", label: "Altceva" },
];
const samples: Record<string, { title: string; adult?: boolean; late?: boolean }> = {
  "DEMO-PROBA-BUN": { title: "O doză Coca-Cola" },
  "DEMO-PROBA-18": { title: "Un Red Bull", adult: true },
  "DEMO-PROBA-EXPIRAT": { title: "Șapcă adidas", late: true },
};

const USED = "bopit.demo.redeemed", FAN = "bopit.fan";
let memory: string[] = [];
const load = <T,>(key: string, empty: T): T => { try { return JSON.parse(localStorage.getItem(key) ?? "null") ?? empty; } catch { return empty; } };
const store = (key: string, value: unknown) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };

export function resetBoothDemo() { memory = []; store(USED, []); }

export async function redeemReward({ token, pin }: RedeemRewardInput): Promise<RedemptionResult> {
  await new Promise((r) => setTimeout(r, 350));
  if (pin !== DEMO_PIN) throw new ApiError("INVALID_PIN", "Invalid booth PIN.");
  const quiz = readReward(token), code = quiz ? token : token.toUpperCase();
  const prize = quiz ?? samples[code] ?? readCode(code, Date.now() / 1000);
  const answer = (status: RedemptionResult["status"]) => ({ status, message: "", rewardTitle: prize?.title ?? null, ageRestricted: prize ? Boolean(prize.adult) : null });
  if (!prize) return answer("invalid");

  // Aplicația fanului deschisă în același browser află și ea că premiul a fost ridicat.
  const fan = load<{ orders?: { id: string; done?: number }[] } | null>(FAN, null), order = fan?.orders?.find((o) => o.id === code);
  memory = [...new Set([...memory, ...load<string[]>(USED, [])])];
  if (memory.includes(code) || order?.done) return answer("already_redeemed");
  if (prize.late) return answer("expired");
  memory.push(code);
  store(USED, memory);
  if (order) { order.done = Math.floor(Date.now() / 1000); store(FAN, fan); }
  return answer("redeemed");
}
