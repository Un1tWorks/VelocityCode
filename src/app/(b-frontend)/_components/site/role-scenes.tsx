import type { Role } from "./content";
import fan from "./roles/fan.webp";
import organizer from "./roles/organizer.webp";
import sponsor from "./roles/sponsor.webp";

// Randări proprii în Blender.
const scenes: Record<Role["id"], string> = {
  fan: fan.src,
  organizer: organizer.src,
  sponsor: sponsor.src,
};

export function RoleScene({ id }: { id: Role["id"] }) {
  return <img className="role-scene" src={scenes[id]} alt="" />;
}
