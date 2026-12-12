import { tr } from "../i18n";
// PLACEHOLDER: textele, linkurile și brandurile de aici sunt demonstrative.
// Schimbă-le doar în acest fișier; componentele nu conțin text de marketing.
export const site = {
  name: "BOP-IT!",
  topLeft: { get label() { return tr("Aplicația", "The app"); }, href: "/app" },
  topRight: { label: "Contact", href: "#" },
  get cta() { return tr("Accesează aplicația", "Open the app"); },
  get back() { return tr("Înapoi la început", "Back to the start"); },
  hero: {
    get title() { return tr("Festivalul intră în joc.", "The festival joins the game."); },
    get text() { return tr("Scanezi brățara, răspunzi la cinci întrebări și îți iei premiul de la stand. Dacă organizezi sau sponsorizezi, vezi câți au ajuns acolo.", "Scan your wristband, answer five questions and pick up your prize at the booth. If you organize or sponsor, you see how many people got there."); },
  },
  nav: [
    { get label() { return tr("Acasă", "Home"); }, to: "top" },
    { get label() { return tr("Pentru cine e", "Who it's for"); }, to: "roles" },
  ],
  contact: [
    { label: "Instagram", href: "#" },
    { label: "Email", href: "#" },
  ],
};

// Sponsorul vede întâi simularea, care merge și fără server. Cifrele campaniei lui se deschid din pagina organizatorului.
export type Role = { id: "fan" | "organizer" | "sponsor"; title: string; text: string; href: string | null };

export const roles: Role[] = [
  { id: "fan", title: "Fan", get text() { return tr("Scanezi, joci și îți iei premiul.", "Scan, play and pick up your prize."); }, href: "/app" },
  { id: "organizer", get title() { return tr("Organizator", "Organizer"); }, get text() { return tr("Scrii ce vrei, iar AI pregătește campania.", "Write what you want and the AI prepares the campaign."); }, href: "/organizer" },
  { id: "sponsor", title: "Sponsor", get text() { return tr("Vezi câți au ajuns la stand.", "See how many people reached the booth."); }, href: "/analytics/simulare" },
];
