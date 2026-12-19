import { wallTimeToUtc } from './pacific-time';
import type { LolSplit } from './lol-schedule';

const rankedRegions = {
  NA: { platform: 'NA1', timeZone: 'America/Los_Angeles' },
  LAN: { platform: 'LA1', timeZone: 'America/Mexico_City' },
  EUW: { platform: 'EUW1', timeZone: 'Europe/London' },
} as const;

export type RankedRegion = keyof typeof rankedRegions;
export const RANKED_REGIONS = Object.keys(rankedRegions) as RankedRegion[];
export const RANKED_REFERENCE_REGION: RankedRegion = 'NA';

export const RANKED_2026_CALENDAR = {
  rankedYear: 2026,
  finalSplit: 3,
  localDate: { year: 2027, month: 1, day: 6 },
  latestLocalCutoff: { hour: 23, minute: 59, second: 59 },
  earliestLocalCutoff: { hour: 23, minute: 59, second: 0 },
  masterLockMinutesBeforeEnd: 15,
  // Add an announcement per server once Riot publishes the relevant times.
  nextSeason: {} as Partial<Record<RankedRegion, {
    queuesReopenAt?: string;
    rankResetAt?: string;
  }>>,
  verifiedOn: '2026-12-18',
  sources: {
    seasonEnd: 'https://support.riotgames.com/en-us/league-of-legends/rewards/end-of-ranked-season-2026',
    patch: 'https://www.leagueoflegends.com/en-us/news/game-updates/league-of-legends-patch-26-24-notes/',
    serverTimeZones:
      'https://support.riotgames.com/en-us/league-of-legends/rewards/league-of-legends-end-of-season-2025-ranked-rewards/',
  },
} as const;

export function getRanked2026Schedule(region: RankedRegion = RANKED_REFERENCE_REGION) {
  const { platform, timeZone } = rankedRegions[region];
  const {
    rankedYear, finalSplit, localDate, earliestLocalCutoff, latestLocalCutoff,
    masterLockMinutesBeforeEnd, nextSeason,
  } = RANKED_2026_CALENDAR;
  const { year, month, day } = localDate;
  const closingStartsAt = wallTimeToUtc(
    timeZone, year, month - 1, day,
    earliestLocalCutoff.hour, earliestLocalCutoff.minute, earliestLocalCutoff.second
  );
  const rankedEndsAt = wallTimeToUtc(
    timeZone, year, month - 1, day,
    latestLocalCutoff.hour, latestLocalCutoff.minute, latestLocalCutoff.second
  );
  // Use Support's cutoff for the timer and treat the patch's earlier cutoff as the
  // start of the closing window, when queue availability should not be assumed.
  const masterLockAt = new Date(rankedEndsAt.getTime() - masterLockMinutesBeforeEnd * 60_000);

  return {
    rankedYear,
    finalSplit,
    region,
    platform,
    timeZone,
    closingStartsAt,
    rankedEndsAt,
    masterLockAt,
    queuesReopenAt: nextSeason[region]?.queuesReopenAt ?? null,
    rankResetAt: nextSeason[region]?.rankResetAt ?? null,
  };
}

export function getRanked2026Status(
  schedule: { masterLockAt: Date | number; rankedEndsAt: Date | number; closingStartsAt: Date | number },
  now: Date | number
) {
  const masterPlusLocked = Number(now) >= Number(schedule.masterLockAt);
  if (Number(now) >= Number(schedule.rankedEndsAt)) {
    return { phase: 'ended', masterPlusLocked } as const;
  }
  if (Number(now) >= Number(schedule.closingStartsAt)) {
    return { phase: 'closing', masterPlusLocked } as const;
  }
  return { phase: 'before-close', masterPlusLocked } as const;
}

export const RANKED_2026_REFERENCE_END = getRanked2026Schedule().rankedEndsAt.toISOString();

export function getRankedEventStatus(timestamp: string | null, now: number) {
  if (!timestamp) return { phase: 'pending' } as const;
  const remaining = Date.parse(timestamp) - now;
  if (!Number.isFinite(remaining)) return { phase: 'pending' } as const;
  if (remaining <= 0) return { phase: 'reached' } as const;
  return { phase: 'scheduled', secondsLeft: Math.ceil(remaining / 1000) } as const;
}

export function getRegionalSeason<T extends {
  startDate: string;
  endDate: string;
  splits?: LolSplit[];
}>(season: T, region: RankedRegion) {
  const schedule = getRanked2026Schedule(region);
  // Keep a stored override when the effective reference deadline differs.
  if (!isRanked2026(season) || Date.parse(season.endDate) !== Date.parse(RANKED_2026_REFERENCE_END)) {
    return { season, timeZone: schedule.timeZone, cutoff: undefined };
  }

  const endDate = schedule.rankedEndsAt.toISOString();
  return {
    season: {
      ...season,
      endDate,
      splits: season.splits?.map((split) => split.splitNumber === schedule.finalSplit
        ? { ...split, endDate }
        : split),
    },
    timeZone: schedule.timeZone,
    cutoff: {
      closingStartsAt: schedule.closingStartsAt.getTime(),
      rankedEndsAt: schedule.rankedEndsAt.getTime(),
      masterLockAt: schedule.masterLockAt.getTime(),
      finalSplit: schedule.finalSplit,
    },
  };
}

export type RankedCountdownCutoff = NonNullable<ReturnType<typeof getRegionalSeason>['cutoff']>;

export function isRanked2026(season: { startDate: string }): boolean {
  return new Date(season.startDate).getUTCFullYear() === RANKED_2026_CALENDAR.rankedYear;
}

export function withOfficialRankedCutoff<T extends {
  startDate: string;
  endDate: string;
  splits?: LolSplit[];
}>(season: T): T {
  if (!isRanked2026(season)) return season;

  return {
    ...season,
    endDate: RANKED_2026_REFERENCE_END,
    ...(season.splits && {
      splits: season.splits.map((split) => split.splitNumber === RANKED_2026_CALENDAR.finalSplit
        ? { ...split, endDate: RANKED_2026_REFERENCE_END }
        : split),
    }),
  };
}
