import type { LolSeason } from './lol-schedule';
import { annualCyclePageUrl } from './wiki-annual-cycle';

/**
 * Checked-in snapshot of League wiki Annual Cycle dates.
 * Used when the live wiki fetch is blocked (Cloudflare) so the daily cron
 * does NOT fall back to inaccurate patch-schedule month heuristics.
 *
 * Source: https://wiki.leagueoflegends.com/en-us/2026_Annual_Cycle
 * + Thematic Season pages (For Demacia, Pandemonium, Classic).
 * Dates are Pacific midnight → UTC.
 */
export const LOL_ANNUAL_CYCLE_FIXTURES: Record<number, LolSeason> = {
  2026: {
    startDate: '2026-01-08T08:00:00.000Z',
    endDate: '2027-01-08T08:00:00.000Z',
    seasonName: 'Season 2026',
    splits: [
      {
        splitNumber: 1,
        splitName: 'For Demacia',
        startDate: '2026-01-08T08:00:00.000Z',
        // Chains to Pandemonium Act I (wiki end Apr 29).
        endDate: '2026-04-29T07:00:00.000Z',
      },
      {
        splitNumber: 2,
        splitName: 'Pandemonium',
        startDate: '2026-04-29T07:00:00.000Z',
        // Chains to Classic Act I (Jul 29), not the wiki "end" Jul 22 gap.
        endDate: '2026-07-29T07:00:00.000Z',
      },
      {
        splitNumber: 3,
        splitName: 'Classic',
        startDate: '2026-07-29T07:00:00.000Z',
        // Wiki has no Season 3 end yet → default Jan 8 next year.
        endDate: '2027-01-08T08:00:00.000Z',
      },
    ],
  },
};

const GENERIC_SPLIT_NAME = /^\d{4} Split \d+$/;

export function getAnnualCycleFixture(
  year: number
): { year: number; season: LolSeason; sourceUrl: string } | null {
  const season = LOL_ANNUAL_CYCLE_FIXTURES[year];
  if (!season) return null;
  return {
    year,
    season,
    sourceUrl: annualCyclePageUrl(year),
  };
}

/** Pick fixture year that contains `now`, else the upcoming/latest known. */
export function getActiveAnnualCycleFixture(
  now: Date = new Date()
): { year: number; season: LolSeason; sourceUrl: string } | null {
  const years = Object.keys(LOL_ANNUAL_CYCLE_FIXTURES)
    .map(Number)
    .sort((a, b) => a - b);

  const candidates = years
    .map((year) => getAnnualCycleFixture(year))
    .filter((c): c is NonNullable<typeof c> => c != null);

  for (const candidate of candidates) {
    const start = new Date(candidate.season.startDate);
    const end = new Date(candidate.season.endDate);
    if (now >= start && now < end) {
      return candidate;
    }
  }

  for (const candidate of candidates) {
    if (now < new Date(candidate.season.startDate)) {
      return candidate;
    }
  }

  return candidates[candidates.length - 1] ?? null;
}

type SeasonLike = {
  splits?: ReadonlyArray<{ splitName?: string | null }> | null;
} | null | undefined;

/**
 * True when stored season data still looks like the old patch-schedule heuristic
 * (generic "YYYY Split N" names) — safe to replace with the wiki fixture.
 * Accepts both LolSeason and API SeasonData (optional splits).
 */
export function looksLikePatchHeuristicSeason(current: SeasonLike): boolean {
  if (!current?.splits?.length) return true;
  return current.splits.every((split) =>
    GENERIC_SPLIT_NAME.test(split.splitName ?? '')
  );
}
