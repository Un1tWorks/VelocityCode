import { fail, ok } from "@/lib/api-response";
import { getSupabaseAdmin } from "@/lib/supabase-server";
import type { OrganizerOptions } from "@/lib/types";

/** GET /api/organizer/options: seeded events and sponsors, and every campaign (newest first). */
export async function GET() {
  try {
    const db = getSupabaseAdmin();
    const [events, sponsors, campaigns] = await Promise.all([
      db.from("events").select("id,name").order("created_at"),
      db.from("sponsors").select("id,name").order("created_at"),
      db.from("campaigns").select("id,name,status").order("created_at", { ascending: false }),
    ]);
    for (const r of [events, sponsors, campaigns]) if (r.error) throw new Error(r.error.message);

    return ok<OrganizerOptions>({
      events: events.data ?? [],
      sponsors: sponsors.data ?? [],
      campaigns: (campaigns.data ?? []).map((c) => ({
        id: c.id,
        name: c.name,
        status: c.status,
        isSimulation: c.name.startsWith("SIMULARE"),
      })),
    });
  } catch (err) {
    console.error("[options]", err);
    return fail("INTERNAL_ERROR", "Could not load the options", 500);
  }
}
