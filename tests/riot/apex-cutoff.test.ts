import { describe, expect, it } from 'vitest';
import { computeApexCutoffs, computeCutoff } from '../../lib/riot/apex-cutoff';

describe('computeCutoff', () => {
  it('returns null for empty or missing entries', () => {
    expect(computeCutoff(undefined)).toBeNull();
    expect(computeCutoff([])).toBeNull();
  });

  it('returns the minimum LP and the player count', () => {
    const result = computeCutoff([
      { leaguePoints: 1499 },
      { leaguePoints: 1207 },
      { leaguePoints: 1320 },
    ]);

    expect(result).toEqual({ cutoffLp: 1207, playerCount: 3 });
  });

  it('ignores entries without a numeric leaguePoints', () => {
    const result = computeCutoff([
      { leaguePoints: 900 },
      { leaguePoints: undefined },
      { leaguePoints: 850 },
    ]);

    expect(result).toEqual({ cutoffLp: 850, playerCount: 2 });
  });

  it('returns null when no entry has numeric LP', () => {
    expect(computeCutoff([{ leaguePoints: undefined }])).toBeNull();
  });
});

describe('computeApexCutoffs', () => {
  it('reads the cutoff at the slot boundary, ignoring decayed stragglers', () => {
    // One decayed Challenger (257) and one decayed Grandmaster (200) that Riot
    // has not demoted yet. A min-based cutoff would wrongly report 257.
    const challenger = [1500, 1300, 1256, 257];
    const grandmaster = [1100, 900, 845, 200];
    const master = [1260, 1255, 1000, 850, 800, 700];

    const result = computeApexCutoffs(challenger, grandmaster, master);

    // 4 challenger slots -> 4th highest LP overall.
    expect(result.challenger).toEqual({ cutoffLp: 1256, playerCount: 4 });
    // 4 + 4 = 8th highest LP overall.
    expect(result.grandmaster).toEqual({ cutoffLp: 900, playerCount: 4 });
  });

  it('clamps to available players when the ladder is smaller than the slots', () => {
    const result = computeApexCutoffs([300, 250], [], []);
    expect(result.challenger).toEqual({ cutoffLp: 250, playerCount: 2 });
    expect(result.grandmaster).toBeNull();
  });

  it('returns nulls when there are no players', () => {
    expect(computeApexCutoffs([], [], [])).toEqual({
      challenger: null,
      grandmaster: null,
    });
  });
});
