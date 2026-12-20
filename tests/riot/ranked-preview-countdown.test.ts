import { describe, expect, it } from 'vitest';
import { countdownState } from '../../app/design-system/countdown-state';
import { getPreviewStart, rankedPreviewTarget } from '../../app/design-review/ranked-preview-clock';

describe('Competitive Legacy countdown preview', () => {
  it.each([
    ['NA', '2027-01-07T07:59:59.000Z'],
    ['LAN', '2027-01-07T05:59:59.000Z'],
    ['EUW', '2027-01-06T23:59:59.000Z'],
  ] as const)('uses the regional cutoff for the season and Split 3 in %s', (region, expected) => {
    const season = rankedPreviewTarget(region, 'season', 'ranked');
    const split = rankedPreviewTarget(region, 3, 'ranked');
    const master = rankedPreviewTarget(region, 3, 'master');
    expect(new Date(season.end).toISOString()).toBe(expected);
    expect(split.end).toBe(season.end);
    expect(master.end).toBe(season.end - 15 * 60_000);
  });

  it.each([[1, 'split-1'], [2, 'split-2'], [3, 'split-3']] as const)(
    'moves from one displayed second to completion at Split %i',
    (period, clock) => {
      const target = rankedPreviewTarget('NA', period, 'ranked');
      const preview = getPreviewStart(clock, 'NA');
      const initial = countdownState(target.start, target.end, preview);
      const before = countdownState(target.start, target.end, target.end - 1);
      expect(initial.units[3].value).toBe(10);
      expect(before).toMatchObject({ phase: 'active', progress: 99 });
      expect(before.units[3].value).toBe(1);
      for (const now of [target.end, target.end + 1000]) {
        const ended = countdownState(target.start, target.end, now);
        expect(ended).toMatchObject({ phase: 'complete', progress: 100 });
        expect(ended.units.map(({ value }) => value)).toEqual([0, 0, 0, 0]);
      }
    },
  );

  it('gives an upcoming split zero progress', () => {
    const { start, end } = rankedPreviewTarget('NA', 2, 'master');
    expect(countdownState(start, end, start - 1000)).toMatchObject({ phase: 'upcoming', progress: 0 });
    expect(end).toBe(rankedPreviewTarget('NA', 2, 'ranked').end);
  });
});
