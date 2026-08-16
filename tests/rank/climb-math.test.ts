import { describe, expect, it } from 'vitest';
import {
  calculateGamesNeeded,
  calculateLpNeeded,
  riotTierToRank,
} from '../../lib/rankData';

describe('calculateLpNeeded with apex cutoffs', () => {
  it('uses division LP below Master', () => {
    const result = calculateLpNeeded({
      currentRank: 'Gold III',
      currentLP: 50,
      targetRank: 'Platinum IV',
    });
    // Gold III → Gold II → Gold I → Plat IV = 3 divisions
    // 50 LP to next + 2*100 = 250
    expect(result.lpNeeded).toBe(250);
  });

  it('adds Challenger cutoff LP when climbing from Diamond', () => {
    const result = calculateLpNeeded({
      currentRank: 'Diamond I',
      currentLP: 80,
      targetRank: 'Challenger',
      cutoffs: { grandmaster: 500, challenger: 1200 },
    });
    // Diamond I → Master: 20 LP, then +1200 Challenger LP
    expect(result.lpNeeded).toBe(1220);
    expect(result.usedFallbackCutoff).toBe(false);
  });

  it('uses remaining Master LP to reach GM cutoff', () => {
    const result = calculateLpNeeded({
      currentRank: 'Master',
      currentLP: 300,
      targetRank: 'Grandmaster',
      cutoffs: { grandmaster: 550, challenger: 1100 },
    });
    expect(result.lpNeeded).toBe(250);
  });

  it('returns 0 when already above Challenger cutoff', () => {
    const result = calculateLpNeeded({
      currentRank: 'Master',
      currentLP: 1500,
      targetRank: 'Challenger',
      cutoffs: { grandmaster: 400, challenger: 1200 },
    });
    expect(result.lpNeeded).toBe(0);
  });
});

describe('calculateGamesNeeded with custom LP swings', () => {
  it('respects +30 / -30 swings', () => {
    // 50% WR with +30/-30 → 0 expected LP → capped path
    const even = calculateGamesNeeded(300, 50, 30, 30);
    expect(even.best).toBe(10); // 300/30
    expect(even.average).toBeGreaterThan(even.best);

    // 60% WR with +30/-30 → 0.6*30 - 0.4*30 = 6 LP/game → 50 games
    const positive = calculateGamesNeeded(300, 60, 30, 30);
    expect(positive.average).toBe(50);
  });
});

describe('riotTierToRank', () => {
  it('maps Riot league fields', () => {
    expect(riotTierToRank('GOLD', 'III')).toBe('Gold III');
    expect(riotTierToRank('MASTER', 'I')).toBe('Master');
    expect(riotTierToRank('CHALLENGER', 'I')).toBe('Challenger');
  });
});
