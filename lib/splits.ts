import { Split } from '@/app/api/lib/getSeasonData';

export function getSplitByNumber(splits?: Split[], splitNumber?: number): Split | null {
  if (!splits || splits.length === 0 || typeof splitNumber !== 'number') return null;
  return splits.find((split) => split.splitNumber === splitNumber) || null;
}

export function getActiveOrNextSplit(splits?: Split[]): Split | null {
  if (!splits || splits.length === 0) return null;

  const now = new Date();
  const active = splits.find((split) => {
    const start = new Date(split.startDate);
    const end = new Date(split.endDate);
    return now >= start && now < end;
  });

  if (active) return active;

  const upcoming = splits.find((split) => new Date(split.endDate) > now);
  return upcoming || splits[splits.length - 1];
}

export function formatSplitLabel(split: Split | null): string | null {
  if (!split) return null;
  return split.splitName ? `${split.splitName}` : `Split ${split.splitNumber}`;
}
