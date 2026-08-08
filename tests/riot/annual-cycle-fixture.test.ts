import { describe, expect, it } from 'vitest';
import {
  getActiveAnnualCycleFixture,
  looksLikePatchHeuristicSeason,
} from '../../lib/riot/annual-cycle-fixture';
import type { LolSeason } from '../../lib/riot/lol-schedule';

describe('annual-cycle-fixture', () => {
  it('returns the 2026 wiki fixture for mid-2026', () => {
    const fixture = getActiveAnnualCycleFixture(
      new Date('2026-08-08T00:00:00.000Z')
    );
    expect(fixture?.year).toBe(2026);
    expect(fixture?.season.splits.map((s) => s.splitName)).toEqual([
      'For Demacia',
      'Pandemonium',
      'Classic',
    ]);
    // Aug 8 2026 is inside Classic (Split 3), not the old heuristic Split 2.
    const classic = fixture!.season.splits[2];
    expect(new Date('2026-08-08T00:00:00.000Z').getTime()).toBeGreaterThanOrEqual(
      new Date(classic.startDate).getTime()
    );
    expect(new Date('2026-08-08T00:00:00.000Z').getTime()).toBeLessThan(
      new Date(classic.endDate).getTime()
    );
  });

  it('detects generic patch-heuristic split names', () => {
    const heuristic: LolSeason = {
      startDate: '2026-01-08T08:00:00.000Z',
      endDate: '2027-01-08T08:00:00.000Z',
      seasonName: 'Season 2026',
      splits: [
        {
          splitNumber: 1,
          splitName: '2026 Split 1',
          startDate: '2026-01-08T08:00:00.000Z',
          endDate: '2026-04-01T07:00:00.000Z',
        },
      ],
    };
    expect(looksLikePatchHeuristicSeason(heuristic)).toBe(true);

    const thematic: LolSeason = {
      startDate: '2026-01-08T08:00:00.000Z',
      endDate: '2027-01-08T08:00:00.000Z',
      seasonName: 'Season 2026',
      splits: [
        {
          splitNumber: 1,
          splitName: 'For Demacia',
          startDate: '2026-01-08T08:00:00.000Z',
          endDate: '2026-04-29T07:00:00.000Z',
        },
      ],
    };
    expect(looksLikePatchHeuristicSeason(thematic)).toBe(false);
  });
});
