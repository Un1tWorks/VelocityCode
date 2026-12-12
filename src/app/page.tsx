import Link from "next/link";

// Hackathon demo entry point. Fan, stage and analytics links need a campaign id
// (printed by `npm run seed`).
export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 p-6">
      <h1 className="text-4xl font-black tracking-tight">STAGEPLAY</h1>
      <p className="text-neutral-400">Hackathon demo surface, not production security.</p>
      <nav className="flex flex-col gap-3 text-lg">
        <Link className="rounded-lg bg-neutral-800 px-4 py-3" href="/organizer">
          Organizer
        </Link>
        <Link className="rounded-lg bg-neutral-800 px-4 py-3" href="/redeem">
          Booth redeem
        </Link>
      </nav>
    </main>
  );
}
