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

    // 4 challenger slots -> pass the player holding the 4th spot (1256).
    expect(result.challenger).toEqual({ cutoffLp: 1256, targetLp: 1257, playerCount: 4 });
    // 4 + 4 = pass the player holding the 8th spot (900).
    expect(result.grandmaster).toEqual({ cutoffLp: 900, targetLp: 901, playerCount: 4 });
  });

  it('sets the climb bar one LP above the last player who would promote', () => {
    // Eight Challenger spots. The bottom four have decayed; four Grandmasters
    // outrank them and will take those spots. The last of those four sits at
    // 1300, so 1300 LP ties them and does not get you in.
    const challenger = [2000, 1900, 1800, 1700, 600, 500, 400, 300];
    const grandmaster = [1600, 1500, 1400, 1300, 200];

    const result = computeApexCutoffs(challenger, grandmaster, []);

    expect(result.challenger).toEqual({ cutoffLp: 1300, targetLp: 1301, playerCount: 8 });
  });

  it('keeps an LP tie at the boundary and sets a strictly higher target', () => {
    const result = computeApexCutoffs([900, 800], [800, 750], [700]);
    expect(result.challenger).toEqual({ cutoffLp: 800, targetLp: 801, playerCount: 2 });
    expect(result.grandmaster).toEqual({ cutoffLp: 750, targetLp: 751, playerCount: 2 });
  });

  it('uses available entries and leaves an empty tier without a cutoff', () => {
    const result = computeApexCutoffs([300, 250], [], []);
    expect(result.challenger).toEqual({ cutoffLp: 250, targetLp: 251, playerCount: 2 });
    expect(result.grandmaster).toBeNull();
  });

  it('returns nulls when there are no players', () => {
    expect(computeApexCutoffs([], [], [])).toEqual({
      challenger: null,
      grandmaster: null,
    });
  });
});
