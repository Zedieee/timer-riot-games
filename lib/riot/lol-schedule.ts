import type { PatchEntry } from './patch-schedule-parser';
import { pacificWallTimeToUtc } from './pacific-time';

export interface LolSplit {
  splitNumber: number;
  splitName: string | null;
  startDate: string;
  endDate: string;
}

export interface LolSeason {
  startDate: string;
  endDate: string;
  seasonName: string;
  splits: LolSplit[];
}

interface ParsedLolPatch {
  year: number;
  patchNumber: number;
  date: Date;
}

/** Optional thematic split names keyed by year then split number. */
export type SplitNameOverrides = Record<string, Record<string, string>>;

// Riot ranked years split into three seasons starting in January, April, August.
const SPLIT_START_MONTHS = [0, 3, 7];

function parseLolPatches(entries: PatchEntry[]): ParsedLolPatch[] {
  const parsed: ParsedLolPatch[] = [];

  for (const entry of entries) {
    const match = entry.patchId.match(/^(\d{2})\.(\d+)/);
    if (!match) {
      continue;
    }

    parsed.push({
      year: 2000 + Number(match[1]),
      patchNumber: Number(match[2]),
      date: new Date(entry.date),
    });
  }

  parsed.sort((a, b) => a.date.getTime() - b.date.getTime());
  return parsed;
}

function firstPatchOfYear(patches: ParsedLolPatch[], year: number): Date | null {
  const ofYear = patches.filter((patch) => patch.year === year);
  if (ofYear.length === 0) {
    return null;
  }
  return ofYear[0].date;
}

function firstPatchInMonth(
  patches: ParsedLolPatch[],
  year: number,
  monthIndex: number
): Date | null {
  const match = patches.find(
    (patch) => patch.year === year && patch.date.getUTCMonth() === monthIndex
  );
  return match ? match.date : null;
}

function defaultSeasonEnd(year: number): Date {
  // Ranked years historically reset around January 8 of the following year.
  return pacificWallTimeToUtc(year + 1, 0, 8);
}

function pickActiveYear(years: number[], starts: Map<number, Date>, now: Date): number {
  for (let i = 0; i < years.length; i += 1) {
    const year = years[i];
    const start = starts.get(year)!;
    const nextYear = years[i + 1];
    const end = nextYear ? starts.get(nextYear)! : defaultSeasonEnd(year);

    if (now >= start && now < end) {
      return year;
    }
  }

  // Before the earliest known season → treat the earliest as upcoming.
  if (years.length > 0 && now < starts.get(years[0])!) {
    return years[0];
  }

  // After everything we know → keep the latest season.
  return years[years.length - 1];
}

function resolveSplitName(
  year: number,
  splitNumber: number,
  overrides: SplitNameOverrides
): string {
  const override = overrides[String(year)]?.[String(splitNumber)];
  return override ?? `${year} Split ${splitNumber}`;
}

function buildSplits(
  patches: ParsedLolPatch[],
  year: number,
  seasonStart: Date,
  seasonEnd: Date,
  splitNameOverrides: SplitNameOverrides
): LolSplit[] {
  const splitStarts = SPLIT_START_MONTHS.map((monthIndex, index) => {
    if (index === 0) {
      // Split 1 always begins with the season itself.
      return seasonStart;
    }
    return firstPatchInMonth(patches, year, monthIndex);
  });

  const splits: LolSplit[] = [];

  for (let i = 0; i < splitStarts.length; i += 1) {
    const start = splitStarts[i];
    if (!start) {
      continue;
    }

    const nextStart = splitStarts[i + 1] ?? null;
    const end = nextStart ?? seasonEnd;
    const splitNumber = i + 1;

    splits.push({
      splitNumber,
      splitName: resolveSplitName(year, splitNumber, splitNameOverrides),
      startDate: start.toISOString(),
      endDate: end.toISOString(),
    });
  }

  return splits;
}

/**
 * Derive the active League of Legends ranked season (start, end, splits) from
 * the official patch schedule. The ranked year runs from its first patch until
 * the first patch of the next year, defaulting to January 8 when not yet
 * published.
 */
export function buildLolSeasonFromPatches(
  entries: PatchEntry[],
  now: Date = new Date(),
  splitNameOverrides: SplitNameOverrides = {}
): LolSeason | null {
  const patches = parseLolPatches(entries);
  if (patches.length === 0) {
    return null;
  }

  const years = Array.from(new Set(patches.map((patch) => patch.year))).sort(
    (a, b) => a - b
  );

  const starts = new Map<number, Date>();
  for (const year of years) {
    const start = firstPatchOfYear(patches, year);
    if (start) {
      starts.set(year, start);
    }
  }

  const activeYear = pickActiveYear(years, starts, now);
  const seasonStart = starts.get(activeYear)!;

  const nextYearIndex = years.indexOf(activeYear) + 1;
  const nextYear = years[nextYearIndex];
  const seasonEnd = nextYear ? starts.get(nextYear)! : defaultSeasonEnd(activeYear);

  const splits = buildSplits(
    patches,
    activeYear,
    seasonStart,
    seasonEnd,
    splitNameOverrides
  );

  return {
    startDate: seasonStart.toISOString(),
    endDate: seasonEnd.toISOString(),
    seasonName: `Season ${activeYear}`,
    splits,
  };
}
