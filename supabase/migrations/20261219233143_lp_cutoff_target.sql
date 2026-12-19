-- Existing snapshots retain their recorded value and an unknown target.
alter table public.lp_cutoffs
  add column target_lp integer
  constraint lp_cutoffs_target_above_cutoff check (target_lp = cutoff_lp + 1);
