-- STAGEPLAY MVP schema. Apply once to the Supabase PostgreSQL database.

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  location text,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  constraint events_valid_dates check (
    starts_at is null or ends_at is null or starts_at <= ends_at
  )
);

create table if not exists public.sponsors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  logo_url text,
  brand_information text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  sponsor_id uuid not null references public.sponsors(id) on delete restrict,
  name text not null,
  description text not null default '',
  objective text not null default '',
  instructions text not null default '',
  game_type text not null default 'quiz' check (game_type = 'quiz'),
  status text not null default 'draft'
    check (status in ('draft', 'active', 'paused', 'completed')),
  reward_title text not null,
  reward_description text not null default '',
  reward_score_threshold integer not null default 0
    check (reward_score_threshold >= 0),
  -- null = unlimited. Decremented atomically by issue_reward(); 0 = out of stock.
  reward_stock integer check (reward_stock is null or reward_stock >= 0),
  -- e.g. alcohol: the booth screen shows "VERIFICA ACTUL" before validating.
  reward_age_restricted boolean not null default false,
  -- fixed expiry date for every reward of this campaign (set by the seed); null = never.
  reward_expires_at timestamptz,
  -- what the sponsor paid for this activation (hypothesis in the demo); used for cost per verified visit.
  activation_price_eur integer check (activation_price_eur is null or activation_price_eur >= 0),
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint campaigns_valid_dates check (
    starts_at is null or ends_at is null or starts_at <= ends_at
  )
);

create table if not exists public.campaign_visits (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  anonymous_session_id text,
  visited_at timestamptz not null default now()
);

-- anonymous_session_id is the device id: crypto.randomUUID() kept in the phone's localStorage.
create table if not exists public.participants (
  id uuid primary key default gen_random_uuid(),
  anonymous_session_id text not null unique,
  -- Server-generated fan display name ("Neon Fox 42"). Fans never type their own name.
  display_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.game_sessions (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  participant_id uuid not null references public.participants(id) on delete cascade,
  score integer not null default 0 check (score >= 0),
  status text not null default 'in_progress'
    check (status in ('in_progress', 'completed')),
  -- crowd battle: assigned alternately at join. UI only if there is time.
  team text check (team is null or team in ('left', 'right')),
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (campaign_id, participant_id),
  unique (id, campaign_id, participant_id)
);

create table if not exists public.game_questions (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  position integer not null check (position > 0),
  prompt text not null,
  options jsonb not null,
  correct_option_index integer not null check (correct_option_index >= 0),
  points integer not null default 10 check (points >= 0),
  created_at timestamptz not null default now(),
  unique (campaign_id, position),
  constraint game_questions_options_array check (
    case
      when jsonb_typeof(options) = 'array' then jsonb_array_length(options) >= 2
      else false
    end
  ),
  constraint game_questions_correct_option_exists check (
    case
      when jsonb_typeof(options) = 'array'
        then correct_option_index < jsonb_array_length(options)
      else false
    end
  )
);

create table if not exists public.rewards (
  id uuid primary key default gen_random_uuid(),
  game_session_id uuid not null unique,
  campaign_id uuid not null,
  participant_id uuid not null,
  token_hash text not null unique,
  status text not null default 'issued'
    check (status in ('issued', 'redeemed', 'expired')),
  expires_at timestamptz,
  redeemed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (id, campaign_id),
  constraint rewards_session_owner_fk foreign key (
    game_session_id, campaign_id, participant_id
  ) references public.game_sessions(id, campaign_id, participant_id) on delete cascade
);

create table if not exists public.redemptions (
  id uuid primary key default gen_random_uuid(),
  reward_id uuid not null unique,
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  redeemed_at timestamptz not null default now(),
  redeemed_by text not null default 'booth',
  constraint redemptions_reward_campaign_fk foreign key (reward_id, campaign_id)
    references public.rewards(id, campaign_id) on delete cascade
);

create index if not exists idx_campaign_visits_campaign_id
  on public.campaign_visits(campaign_id);
-- one visit per device per campaign (reloads do not inflate visits)
create unique index if not exists uniq_campaign_visits_device
  on public.campaign_visits(campaign_id, anonymous_session_id)
  where anonymous_session_id is not null;
-- leaderboard order: score desc, duration asc, completed_at asc
create index if not exists idx_game_sessions_campaign_score
  on public.game_sessions(campaign_id, score desc, (completed_at - started_at) asc, completed_at asc)
  where status = 'completed';
create index if not exists idx_game_questions_campaign_position
  on public.game_questions(campaign_id, position);
create index if not exists idx_rewards_campaign_status
  on public.rewards(campaign_id, status);

-- All MVP database access goes through server-side Next.js routes using the
-- Supabase service-role key. No anon/browser policies are needed for the demo.
alter table public.events enable row level security;
alter table public.sponsors enable row level security;
alter table public.campaigns enable row level security;
alter table public.campaign_visits enable row level security;
alter table public.participants enable row level security;
alter table public.game_sessions enable row level security;
alter table public.game_questions enable row level security;
alter table public.rewards enable row level security;
alter table public.redemptions enable row level security;

-- Functions in public must never be callable through the REST API with the anon key.
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

-- Issues the reward for a completed session and decrements the campaign stock in ONE transaction.
-- Idempotent: a second call for the same session returns 'already_issued' and changes nothing.
-- The reward id is generated by the server so that the raw token can be recomputed:
--   token = base64url(HMAC-SHA256(REWARD_TOKEN_SECRET, rewardId)), token_hash = sha256(token)
create or replace function public.issue_reward(
  p_reward_id uuid,
  p_game_session_id uuid,
  p_campaign_id uuid,
  p_participant_id uuid,
  p_token_hash text
)
returns table (result text, reward_id uuid)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing uuid;
  v_campaign public.campaigns%rowtype;
begin
  select r.id into v_existing from public.rewards r where r.game_session_id = p_game_session_id;
  if found then
    return query select 'already_issued'::text, v_existing;
    return;
  end if;

  select * into v_campaign from public.campaigns c where c.id = p_campaign_id for update;
  if not found then
    return query select 'invalid'::text, null::uuid;
    return;
  end if;

  if v_campaign.reward_stock is not null then
    if v_campaign.reward_stock <= 0 then
      return query select 'out_of_stock'::text, null::uuid;
      return;
    end if;
    update public.campaigns set reward_stock = reward_stock - 1 where id = p_campaign_id;
  end if;

  insert into public.rewards (id, game_session_id, campaign_id, participant_id, token_hash, expires_at)
  values (p_reward_id, p_game_session_id, p_campaign_id, p_participant_id, p_token_hash, v_campaign.reward_expires_at);

  return query select 'issued'::text, p_reward_id;
end;
$$;

revoke all on function public.issue_reward(uuid, uuid, uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.issue_reward(uuid, uuid, uuid, uuid, text) to service_role;

-- Locks the reward row and performs the state transition + redemption insert
-- in one database transaction. Concurrent requests cannot both redeem it.
create or replace function public.redeem_reward(
  p_token_hash text,
  p_redeemed_by text default 'booth'
)
returns table (result text, reward_id uuid)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_reward public.rewards%rowtype;
begin
  select *
    into v_reward
    from public.rewards r
   where r.token_hash = p_token_hash
   for update;

  if not found then
    return query select 'invalid'::text, null::uuid;
    return;
  end if;

  if v_reward.status = 'redeemed' then
    return query select 'already_redeemed'::text, v_reward.id;
    return;
  end if;

  if v_reward.status = 'expired'
     or (v_reward.expires_at is not null and v_reward.expires_at <= now()) then
    update public.rewards
       set status = 'expired'
     where id = v_reward.id;
    return query select 'expired'::text, v_reward.id;
    return;
  end if;

  if v_reward.status <> 'issued' then
    return query select 'invalid'::text, v_reward.id;
    return;
  end if;

  update public.rewards
     set status = 'redeemed', redeemed_at = now()
   where id = v_reward.id;

  insert into public.redemptions (reward_id, campaign_id, redeemed_by)
  values (v_reward.id, v_reward.campaign_id, coalesce(nullif(p_redeemed_by, ''), 'booth'));

  return query select 'redeemed'::text, v_reward.id;
end;
$$;

revoke all on function public.redeem_reward(text, text) from public, anon, authenticated;
grant execute on function public.redeem_reward(text, text) to service_role;

-- ---------------------------------------------------------------------------
-- A9 hardening (12 Dec 2026). Supabase grants table privileges to anon and
-- authenticated by default. RLS with no policies already hides every row, but
-- the Data API must refuse those roles outright (root CLAUDE.md, section 9).
-- The app uses only service_role, which keeps its own grants and bypasses RLS.
-- Idempotent: on a database created before 12 Dec, run just this block.
-- ---------------------------------------------------------------------------
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
