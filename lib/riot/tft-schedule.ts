import fallbackSets from '../tft-sets.json';
import type { PatchEntry } from './patch-schedule-parser';

export interface TftSetRange {
  setNumber: number;
  name: string;
  start: string;
  end: string;
  endDateEstimated?: boolean;
}

// Known set names; future sets fall back to "Set {N}" until Riot publishes them.
const TFT_SET_NAMES: Record<number, string> = {
  16: 'Lore & Legends',
  17: 'SPACEGODS',
};

// Published set launch dates take precedence over the preliminary patch schedule.
const publishedLaunches = new Map(fallbackSets
  .filter((set) => set.setNumber === 18 || set.setNumber === 19)
  .map((set) => [set.setNumber, set]));

export function reconcilePublishedTftLaunches(sets: TftSetRange[]): TftSetRange[] {
  return sets.map((set) => {
    const launch = publishedLaunches.get(set.setNumber);
    const nextLaunch = publishedLaunches.get(set.setNumber + 1);
    return {
      ...set,
      ...(launch && { name: launch.name, start: launch.start }),
      ...(nextLaunch && { end: nextLaunch.start, endDateEstimated: false }),
    };
  });
}

interface ParsedTftPatch {
  setNumber: number;
  date: Date;
}

function parseTftPatches(entries: PatchEntry[]): ParsedTftPatch[] {
  const parsed: ParsedTftPatch[] = [];

  for (const entry of entries) {
    const match = entry.patchId.match(/^TFT\s*(\d+)\.(\d+)/i);
    if (!match) {
      continue;
    }

    parsed.push({
      setNumber: Number(match[1]),
      date: new Date(entry.date),
    });
  }

  parsed.sort((a, b) => a.date.getTime() - b.date.getTime());
  return parsed;
}

function estimateFinalSetEnd(start: Date, previousLengthMs: number | null): Date {
  if (previousLengthMs && previousLengthMs > 0) {
    return new Date(start.getTime() + previousLengthMs);
  }

  // TFT sets run roughly four months; use that until the next set is published.
  const fallback = new Date(start);
  fallback.setUTCMonth(fallback.getUTCMonth() + 4);
  return fallback;
}

/**
 * Derive the full list of TFT sets (start/end ranges) from the official patch
 * schedule. A set starts with its first patch and ends when the next set
 * begins; the latest set's end is estimated until Riot publishes the next one.
 *
 * Published launch names take precedence over external names and local defaults.
 */
export function buildTftSetsFromPatches(
  entries: PatchEntry[],
  names: Record<number, string> = {}
): TftSetRange[] {
  const patches = parseTftPatches(entries);
  if (patches.length === 0) {
    return [];
  }

  const startBySet = new Map<number, Date>();
  for (const patch of patches) {
    const existing = startBySet.get(patch.setNumber);
    if (!existing || patch.date < existing) {
      startBySet.set(patch.setNumber, patch.date);
    }
  }

  if (startBySet.has(18) || startBySet.has(19)) {
    for (const [number, launch] of publishedLaunches) {
      if (startBySet.has(number) || (number === 19 && startBySet.has(18))) {
        startBySet.set(number, new Date(launch.start));
      }
    }
  }

  const setNumbers = Array.from(startBySet.keys()).sort((a, b) => a - b);

  const ranges: TftSetRange[] = [];

  for (let i = 0; i < setNumbers.length; i += 1) {
    const setNumber = setNumbers[i];
    const start = startBySet.get(setNumber)!;
    const nextSetNumber = setNumbers[i + 1];
    const nextStart = nextSetNumber ? startBySet.get(nextSetNumber)! : null;

    let end: Date;
    if (nextStart) {
      end = nextStart;
    } else {
      const previousStart = i > 0 ? startBySet.get(setNumbers[i - 1])! : null;
      const previousLength = previousStart ? start.getTime() - previousStart.getTime() : null;
      end = estimateFinalSetEnd(start, previousLength);
    }

    ranges.push({
      setNumber,
      name: names[setNumber] ?? TFT_SET_NAMES[setNumber] ?? `Set ${setNumber}`,
      start: start.toISOString(),
      end: end.toISOString(),
      endDateEstimated: !publishedLaunches.has(setNumber + 1),
    });
  }

  return reconcilePublishedTftLaunches(ranges);
}
