import { describe, expect, it } from 'vitest';
import { buildTftSetsFromPatches } from '../../lib/riot/tft-schedule';
import type { PatchEntry } from '../../lib/riot/patch-schedule-parser';

const patches: PatchEntry[] = [
  { patchId: 'TFT16.2', dateLabel: 'January 8, 2026', date: '2026-01-08T08:00:00.000Z' },
  { patchId: 'TFT16.5', dateLabel: 'March 4, 2026', date: '2026-03-04T08:00:00.000Z' },
  { patchId: 'TFT17.1', dateLabel: 'April 15, 2026', date: '2026-04-15T07:00:00.000Z' },
  { patchId: 'TFT17.5', dateLabel: 'June 10, 2026', date: '2026-06-10T07:00:00.000Z' },
  { patchId: 'TFT18.1', dateLabel: 'August 12, 2026', date: '2026-08-12T07:00:00.000Z' },
];

describe('buildTftSetsFromPatches', () => {
  it('returns an empty array without patches', () => {
    expect(buildTftSetsFromPatches([])).toEqual([]);
  });

  it('derives set ranges with the next set start as the previous set end', () => {
    const sets = buildTftSetsFromPatches(patches);

    expect(sets).toHaveLength(4);

    expect(sets[0]).toMatchObject({
      setNumber: 16,
      name: 'Lore & Legends',
      start: '2026-01-08T08:00:00.000Z',
      end: '2026-04-15T07:00:00.000Z',
    });
    expect(sets[1]).toMatchObject({
      setNumber: 17,
      name: 'SPACEGODS',
      start: '2026-04-15T07:00:00.000Z',
      end: '2026-08-26T07:00:00.000Z',
    });
  });

  it('keeps launch names while accepting external names for other sets', () => {
    const sets = buildTftSetsFromPatches(patches, {
      17: 'Space Gods',
      18: 'K.O. Coliseum',
    });

    // External name overrides the in-code "SPACEGODS".
    expect(sets.find((s) => s.setNumber === 17)?.name).toBe('Space Gods');
    // The published set name takes precedence.
    expect(sets.find((s) => s.setNumber === 18)?.name).toBe('Enchanted Wilds');
    // No external entry → in-code map still wins.
    expect(sets.find((s) => s.setNumber === 16)?.name).toBe('Lore & Legends');
  });

  it('uses published launch dates even when the patch fixture is outdated', () => {
    const sets = buildTftSetsFromPatches([
      ...patches,
      { patchId: 'TFT19.1', dateLabel: 'December 1, 2026', date: '2026-12-01T08:00:00.000Z' },
    ]);
    expect(sets[2]).toMatchObject({
      setNumber: 18, name: 'Enchanted Wilds', start: '2026-08-26T07:00:00.000Z',
      end: '2026-12-02T08:00:00.000Z', endDateEstimated: false,
    });
    expect(sets[3]).toMatchObject({
      setNumber: 19, name: 'Prismatic Tour', start: '2026-12-02T08:00:00.000Z', endDateEstimated: true,
    });
    expect(Date.parse(sets[3].end)).toBeGreaterThan(Date.parse(sets[3].start));
  });
});
