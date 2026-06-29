import { describe, expect, it } from 'vitest';
import { computeCutoff } from '../../lib/riot/apex-cutoff';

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
