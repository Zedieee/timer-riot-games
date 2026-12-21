import { LOL_ANNUAL_CYCLE_FIXTURES } from '../../lib/riot/annual-cycle-fixture';
import { getRanked2026Schedule, RANKED_2026_CALENDAR, type RankedRegion } from '../../lib/riot/ranked-calendar';

export const previewClocks = ['default', 'split-1', 'split-2', 'split-3', 'master'] as const;
export type PreviewClock = (typeof previewClocks)[number];
export type RankedPeriod = 'season' | number;
export type RankedBracket = 'ranked' | 'master';

const calendar = LOL_ANNUAL_CYCLE_FIXTURES[2026];
export const rankedSplits = calendar.splits.map((split) => ({
  number: split.splitNumber,
  start: Date.parse(split.startDate),
  end: Date.parse(split.endDate),
}));

export function isRegionalClose(period: RankedPeriod) {
  return period === 'season' || period === RANKED_2026_CALENDAR.finalSplit;
}

export function rankedPreviewTarget(region: RankedRegion, period: RankedPeriod, bracket: RankedBracket) {
  const schedule = getRanked2026Schedule(region);
  const split = rankedSplits.find((entry) => entry.number === period);
  const start = split?.start ?? Date.parse(calendar.startDate);
  const end = split && !isRegionalClose(period)
    ? split.end
    : Number(bracket === 'master' ? schedule.masterLockAt : schedule.rankedEndsAt);
  return { start, end, timeZone: schedule.timeZone };
}

export function getPreviewStart(clock: PreviewClock, region: RankedRegion) {
  if (clock === 'default') return Date.UTC(2026, 11, 19, 23, 35, 15);
  const period = clock === 'master' ? 'season' : Number(clock.at(-1));
  return rankedPreviewTarget(region, period, clock === 'master' ? 'master' : 'ranked').end - 10_000;
}
