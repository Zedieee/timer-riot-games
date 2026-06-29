import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parsePatchTable, parsePacificDateLabel } from '../../lib/riot/patch-schedule-parser';

const lolHtml = readFileSync(
  resolve(__dirname, '../fixtures/lol-patch-schedule.html'),
  'utf-8'
);
const tftHtml = readFileSync(
  resolve(__dirname, '../fixtures/tft-patch-schedule.html'),
  'utf-8'
);

describe('parsePacificDateLabel', () => {
  it('converts a PST date (winter) to UTC at midnight PT', () => {
    const date = parsePacificDateLabel('January 8, 2026 (Thursday)');
    expect(date?.toISOString()).toBe('2026-01-08T08:00:00.000Z');
  });

  it('converts a PDT date (summer) to UTC at midnight PT', () => {
    const date = parsePacificDateLabel('August 6, 2026 (Thursday)');
    expect(date?.toISOString()).toBe('2026-08-06T07:00:00.000Z');
  });

  it('returns null for an unparseable label', () => {
    expect(parsePacificDateLabel('Scheduled Date (Pacific Time)')).toBeNull();
  });
});

describe('parsePatchTable', () => {
  it('parses the LoL schedule and skips the header row', () => {
    const patches = parsePatchTable(lolHtml);

    expect(patches).toHaveLength(7);
    expect(patches[0]).toMatchObject({
      patchId: '26.01',
      date: '2026-01-08T08:00:00.000Z',
    });
    expect(patches.at(-1)).toMatchObject({
      patchId: '26.24',
      date: '2026-12-09T08:00:00.000Z',
    });
  });

  it('parses the TFT schedule with set-prefixed patch ids', () => {
    const patches = parsePatchTable(tftHtml);

    expect(patches).toHaveLength(6);
    expect(patches[0].patchId).toBe('TFT16.2');
    expect(patches.find((p) => p.patchId === 'TFT17.1')?.date).toBe(
      '2026-04-15T07:00:00.000Z'
    );
  });

  it('returns an empty array when there is no table', () => {
    expect(parsePatchTable('<div>no table here</div>')).toEqual([]);
  });
});
