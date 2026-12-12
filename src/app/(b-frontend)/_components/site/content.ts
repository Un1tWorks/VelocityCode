// PLACEHOLDER: textele, linkurile și brandurile de aici sunt demonstrative.
// Schimbă-le doar în acest fișier; componentele nu conțin text de marketing.
export const site = {
  name: "BOP-IT!",
  topLeft: { label: "Aplicația", href: "/app" },
  topRight: { label: "Contact", href: "#" },
  cta: "Accesează aplicația",
  back: "Înapoi la început",
  hero: {
    title: "Festivalul intră în joc.",
    text: "Scanezi brățara, răspunzi la cinci întrebări și îți iei premiul de la stand. Dacă organizezi sau sponsorizezi, vezi câți au ajuns acolo.",
  },
  nav: [
    { label: "Acasă", to: "top" },
    { label: "Pentru cine e", to: "roles" },
  ],
  contact: [
    { label: "Instagram", href: "#" },
    { label: "Email", href: "#" },
  ],
};

// Sponsorul vede întâi simularea, care merge și fără server. Cifrele campaniei lui se deschid din pagina organizatorului.
export type Role = { id: "fan" | "organizer" | "sponsor"; title: string; text: string; href: string | null };

export const roles: Role[] = [
  { id: "fan", title: "Fan", text: "Scanezi, joci și îți iei premiul.", href: "/app" },
  { id: "organizer", title: "Organizator", text: "Scrii ce vrei, iar AI pregătește campania.", href: "/organizer" },
  { id: "sponsor", title: "Sponsor", text: "Vezi câți au ajuns la stand.", href: "/analytics/simulare" },
];
