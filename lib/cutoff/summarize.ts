export interface CutoffSnapshot {
  cutoffLp: number;
  /** Null for legacy readings whose calculation was not recorded. */
  targetLp: number | null;
  playerCount: number;
  capturedAt: string;
}

export interface CutoffSummary {
  latest: CutoffSnapshot | null;
  comparison: CutoffSnapshot | null;
  deltaLp: number | null;
  comparisonHours: number;
  series: CutoffSnapshot[];
}

/**
 * Reduce a list of cutoff snapshots into the latest value and the change
 * versus the most recent comparable snapshot at least `comparisonHours` old.
 */
export function summarizeCutoff(
  snapshots: CutoffSnapshot[],
  comparisonHours = 48
): CutoffSummary {
  const series = [...snapshots].sort(
    (a, b) => new Date(a.capturedAt).getTime() - new Date(b.capturedAt).getTime()
  );

  if (series.length === 0) {
    return { latest: null, comparison: null, deltaLp: null, comparisonHours, series };
  }

  const latest = series[series.length - 1];
  const targetTime =
    new Date(latest.capturedAt).getTime() - comparisonHours * 3600 * 1000;

  let comparison: CutoffSnapshot | null = null;
  for (const snapshot of series) {
    if (new Date(snapshot.capturedAt).getTime() > targetTime) {
      break;
    }
    if (latest.targetLp !== null && snapshot.targetLp !== null) {
      comparison = snapshot;
    }
  }

  const deltaLp = comparison ? latest.cutoffLp - comparison.cutoffLp : null;

  return { latest, comparison, deltaLp, comparisonHours, series };
}
