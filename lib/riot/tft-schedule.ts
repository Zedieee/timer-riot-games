import type { PatchEntry } from './patch-schedule-parser';

export interface TftSetRange {
  setNumber: number;
  name: string;
  start: string;
  end: string;
}

// Known set names; future sets fall back to "Set {N}" until Riot publishes them.
const TFT_SET_NAMES: Record<number, string> = {
  16: 'Lore & Legends',
  17: 'SPACEGODS',
};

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
 * Set names are resolved with the precedence: external `names` (KV override +
 * CommunityDragon) → in-code map → generic "Set {N}".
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
    });
  }

  return ranges;
}
