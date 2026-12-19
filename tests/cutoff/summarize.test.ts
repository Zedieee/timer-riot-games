import { describe, expect, it } from 'vitest';
import { summarizeCutoff, type CutoffSnapshot } from '../../lib/cutoff/summarize';

function snap(capturedAt: string, cutoffLp: number, targetLp: number | null = cutoffLp + 1): CutoffSnapshot {
  return { capturedAt, cutoffLp, targetLp, playerCount: 300 };
}

describe('summarizeCutoff', () => {
  it('handles an empty series', () => {
    const summary = summarizeCutoff([]);
    expect(summary.latest).toBeNull();
    expect(summary.deltaLp).toBeNull();
  });

  it('computes the latest value and 48h delta', () => {
    const series = [
      snap('2026-06-25T00:00:00.000Z', 1180),
      snap('2026-06-27T00:00:00.000Z', 1194), // exactly 48h before latest
      snap('2026-06-28T00:00:00.000Z', 1201),
      snap('2026-06-29T00:00:00.000Z', 1207),
    ];

    const summary = summarizeCutoff(series, 48);
    expect(summary.latest?.cutoffLp).toBe(1207);
    expect(summary.comparison?.cutoffLp).toBe(1194);
    expect(summary.deltaLp).toBe(13);
  });

  it('returns a null delta when there is no old enough snapshot', () => {
    const series = [
      snap('2026-06-29T00:00:00.000Z', 1207),
      snap('2026-06-29T06:00:00.000Z', 1210),
    ];

    const summary = summarizeCutoff(series, 48);
    expect(summary.latest?.cutoffLp).toBe(1210);
    expect(summary.deltaLp).toBeNull();
  });

  it('retains historical values and skips the delta across calculation changes', () => {
    const historical = snap('2026-06-25T00:00:00.000Z', 1181, null);
    const current = snap('2026-06-29T00:00:00.000Z', 1207);
    expect(summarizeCutoff([historical, current])).toMatchObject({
      series: [historical, current],
      latest: current,
      comparison: null,
      deltaLp: null,
    });
    expect(summarizeCutoff([historical, { ...current, targetLp: null }]).deltaLp).toBeNull();
  });

  it('sorts unordered input before summarizing', () => {
    const series = [
      snap('2026-06-29T00:00:00.000Z', 1207),
      snap('2026-06-25T00:00:00.000Z', 1180),
      snap('2026-06-27T00:00:00.000Z', 1194),
    ];

    const summary = summarizeCutoff(series, 48);
    expect(summary.series[0].cutoffLp).toBe(1180);
    expect(summary.latest?.cutoffLp).toBe(1207);
    expect(summary.deltaLp).toBe(13);
  });
});
