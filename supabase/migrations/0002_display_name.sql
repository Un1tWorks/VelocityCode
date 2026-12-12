-- Server-generated fan display name ("Neon Fox 42"), shown on the leaderboard
-- and on the fan's result screen. Fans never type their own name.
alter table public.participants
  add column if not exists display_name text;
