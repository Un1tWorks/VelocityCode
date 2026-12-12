/**
 * Server-generated fan display names ("Neon Fox 42"). Fans never type a name,
 * so nothing offensive reaches the stage screen. Word lists are curated: keep them neutral.
 */
const ADJECTIVES = [
  "Neon", "Lucky", "Cosmic", "Electric", "Golden", "Sunny", "Turbo", "Funky",
  "Mighty", "Swift", "Brave", "Happy", "Silver", "Wild", "Groovy", "Jolly",
  "Laser", "Retro", "Sonic", "Stellar", "Velvet", "Bouncy", "Chill", "Dizzy",
] as const;

const ANIMALS = [
  "Fox", "Panda", "Tiger", "Owl", "Dolphin", "Falcon", "Koala", "Otter",
  "Lynx", "Penguin", "Llama", "Gecko", "Hedgehog", "Raccoon", "Wolf", "Bison",
  "Zebra", "Parrot", "Jaguar", "Seal", "Badger", "Moose", "Lemur", "Puffin",
] as const;

function pick<T>(list: readonly T[], rand: () => number): T {
  return list[Math.floor(rand() * list.length)];
}

/** e.g. "Neon Fox 42", "Lucky Panda 07". Pass `rand` for deterministic names (seed). */
export function playerLabel(rand: () => number = Math.random): string {
  const n = 1 + Math.floor(rand() * 99);
  return `${pick(ADJECTIVES, rand)} ${pick(ANIMALS, rand)} ${String(n).padStart(2, "0")}`;
}
