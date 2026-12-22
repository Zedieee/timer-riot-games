import { it, expect } from 'vitest';
import { getSeries, trace, type Reading } from '@/lib/cutoff/chart';

const halfHour = 1800000;

it.each([7, 14, 30])('keeps all original LP and targets for %i days', (days) => {
  const source: Reading[] = Array.from({ length: days * 48 }, (_, i) => [
    i * halfHour,
    800 + (i % 23),
    i < 18 ? null : 801 + (i % 23),
  ]);
  const original = structuredClone(source);
  const trend = getSeries(source, days, false);
  const all = getSeries(source, days, true);
  expect(all.points).toEqual(original);
  expect(source).toEqual(original);
  expect(trend.points.length).toBeLessThan(source.length);
  expect(trend.points.every((row) => source.includes(row))).toBe(true);
  expect(trend.points.at(-1)).toEqual(source.at(-1));
  expect([trend.low, trend.high]).toEqual([800, 822]);
  expect(trend.lines).toHaveLength(2);
  expect(trend.lines[0].at(-1)).toEqual(source[17]);
  expect(trend.lines[1][0]).toEqual(source[18]);
});

it('never draws across missing intervals or changes in method', () => {
  const rows: Reading[] = [
    [0, 400, null],
    [halfHour, 401, 402],
    [6 * halfHour, 402, 403],
  ];
  expect(getSeries(rows, 30, false).lines).toEqual(rows.map((r) => [r]));
});

it('keeps flat and single readings inside a non-empty scale', () => {
  const { ticks } = getSeries([[0, 800, null]], 7, false);
  expect(ticks[0]).toBeLessThan(800);
  expect(ticks.at(-1)).toBeGreaterThan(800);
});

it('keeps curve anchors and control heights within observed values', () => {
  expect(
    trace([
      [0, 10],
      [20, 5],
    ]),
  ).toBe('M0,10C7,10,13,5,20,5');
});
