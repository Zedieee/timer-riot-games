import { describe, expect, it } from 'vitest';
import { buildLolSeasonFromPatches } from '../../lib/riot/lol-schedule';
import type { PatchEntry } from '../../lib/riot/patch-schedule-parser';

const NOW = new Date('2026-06-01T00:00:00.000Z');

const baseYear: PatchEntry[] = [
  { patchId: '26.01', dateLabel: 'January 8, 2026', date: '2026-01-08T08:00:00.000Z' },
  { patchId: '26.02', dateLabel: 'January 22, 2026', date: '2026-01-22T08:00:00.000Z' },
  { patchId: '26.07', dateLabel: 'April 2, 2026', date: '2026-04-02T07:00:00.000Z' },
  { patchId: '26.14', dateLabel: 'August 6, 2026', date: '2026-08-06T07:00:00.000Z' },
  { patchId: '26.24', dateLabel: 'December 9, 2026', date: '2026-12-09T08:00:00.000Z' },
];

describe('buildLolSeasonFromPatches', () => {
  it('returns null without patches', () => {
    expect(buildLolSeasonFromPatches([], NOW)).toBeNull();
  });

  it('derives season start, default end and three splits', () => {
    const season = buildLolSeasonFromPatches(baseYear, NOW)!;

    expect(season.seasonName).toBe('Season 2026');
    expect(season.startDate).toBe('2026-01-08T08:00:00.000Z');
    // No 27.01 patch published → default to January 8 of next year (midnight PT / PST).
    expect(season.endDate).toBe('2027-01-08T08:00:00.000Z');

    expect(season.splits).toHaveLength(3);
    expect(season.splits[0]).toMatchObject({
      splitNumber: 1,
      startDate: '2026-01-08T08:00:00.000Z',
      endDate: '2026-04-02T07:00:00.000Z',
    });
    expect(season.splits[1]).toMatchObject({
      splitNumber: 2,
      startDate: '2026-04-02T07:00:00.000Z',
      endDate: '2026-08-06T07:00:00.000Z',
    });
    expect(season.splits[2]).toMatchObject({
      splitNumber: 3,
      startDate: '2026-08-06T07:00:00.000Z',
      endDate: '2027-01-08T08:00:00.000Z',
    });
  });

  it('applies the default "{year} Split N" names', () => {
    const season = buildLolSeasonFromPatches(baseYear, NOW)!;
    expect(season.splits.map((s) => s.splitName)).toEqual([
      '2026 Split 1',
      '2026 Split 2',
      '2026 Split 3',
    ]);
  });

  it('honors thematic split name overrides per year', () => {
    const season = buildLolSeasonFromPatches(baseYear, NOW, {
      '2026': { '1': 'For Demacia' },
    })!;
    expect(season.splits[0].splitName).toBe('For Demacia');
    // Splits without an override keep the deterministic name.
    expect(season.splits[1].splitName).toBe('2026 Split 2');
  });

  it('uses the next year first patch as explicit season end when present', () => {
    const withNextYear: PatchEntry[] = [
      ...baseYear,
      { patchId: '27.01', dateLabel: 'January 7, 2027', date: '2027-01-07T08:00:00.000Z' },
    ];

    const season = buildLolSeasonFromPatches(withNextYear, NOW)!;

    expect(season.endDate).toBe('2027-01-07T08:00:00.000Z');
    expect(season.splits.at(-1)?.endDate).toBe('2027-01-07T08:00:00.000Z');
  });
});
