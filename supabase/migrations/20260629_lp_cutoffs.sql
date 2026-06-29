-- LP cutoff snapshots for the Challenger / Grandmaster cutoff tool.
-- Each row is a point-in-time reading captured by the sync-lp-cutoffs cron.

create table if not exists public.lp_cutoffs (
  id bigint generated always as identity primary key,
  region text not null,
  tier text not null,
  queue text not null default 'RANKED_SOLO_5x5',
  cutoff_lp integer not null,
  player_count integer not null,
  captured_at timestamptz not null default now()
);

create index if not exists lp_cutoffs_lookup_idx
  on public.lp_cutoffs (region, tier, queue, captured_at desc);

-- Public read access; writes happen only via the service-role key in the cron.
alter table public.lp_cutoffs enable row level security;

drop policy if exists "lp_cutoffs_public_read" on public.lp_cutoffs;
create policy "lp_cutoffs_public_read"
  on public.lp_cutoffs
  for select
  using (true);
