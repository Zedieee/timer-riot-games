import { describe, expect, it } from 'vitest';
import { calculateDecay } from '@/lib/decay/calculateDecay';
import {
  LOL_FLEX_QUEUE_TYPE,
  LOL_SOLO_QUEUE_TYPE,
  TFT_RANKED_QUEUE_TYPE,
} from '@/lib/decay/queues';
import type { MatchSummary, RankData } from '@/lib/decay/types';

const MS_PER_DAY = 86_400_000;
const now = Date.UTC(2026, 5, 1);

function rank(tier: string, queueType: string, lp = 100): RankData {
  return {
    queueType,
    tier,
    rank: 'I',
    leaguePoints: lp,
    wins: 10,
    losses: 10,
  };
}

function matchAt(daysAgo: number): MatchSummary {
  return {
    matchId: `m-${daysAgo}`,
    timestamp: now - daysAgo * MS_PER_DAY,
  };
}

describe('calculateDecay queue selection', () => {
  it('uses Flex rank when queueType is RANKED_FLEX_SR', () => {
    const rankData = [
      rank('DIAMOND', LOL_SOLO_QUEUE_TYPE, 50),
      rank('MASTER', LOL_FLEX_QUEUE_TYPE, 120),
    ];
    const matches = [matchAt(3), matchAt(1)];
    const result = calculateDecay(
      rankData,
      matches,
      { queueType: LOL_FLEX_QUEUE_TYPE, ruleset: 'lol' },
      now
    );
    expect(result.tier).toBe('MASTER');
    expect(result.isDecayEligible).toBe(true);
    expect(result.leaguePoints).toBe(120);
  });

  it('does not decay TFT Diamond', () => {
    const rankData = [rank('DIAMOND', TFT_RANKED_QUEUE_TYPE)];
    const result = calculateDecay(
      rankData,
      [],
      { queueType: TFT_RANKED_QUEUE_TYPE, ruleset: 'tft' },
      now
    );
    expect(result.isDecayEligible).toBe(false);
    expect(result.tier).toBe('DIAMOND');
  });

  it('reports the TFT Master penalty without asserting decay from an empty history', () => {
    const rankData = [rank('MASTER', TFT_RANKED_QUEUE_TYPE)];
    const result = calculateDecay(
      rankData,
      [],
      { queueType: TFT_RANKED_QUEUE_TYPE, ruleset: 'tft' },
      now
    );
    expect(result.lpLossPerDecay).toBe(50);
    expect(result.maxBankedDays).toBe(14);
    expect(result.isCurrentlyDecaying).toBe(false);
  });

  it('applies TFT Challenger LP loss rate', () => {
    const rankData = [rank('CHALLENGER', TFT_RANKED_QUEUE_TYPE)];
    const result = calculateDecay(rankData, [matchAt(5)], {
      queueType: TFT_RANKED_QUEUE_TYPE,
      ruleset: 'tft',
    }, now);
    expect(result.lpLossPerDecay).toBe(250);
  });
});
describe('daily decay estimate', () => {
  it('uses one daily cycle across several gaps shorter than 24 hours', () => {
    const result = calculateDecay(
      [rank('GRANDMASTER', TFT_RANKED_QUEUE_TYPE)],
      [matchAt(46 / 24), matchAt(23 / 24), matchAt(0)],
      { queueType: TFT_RANKED_QUEUE_TYPE, ruleset: 'tft' }, now,
    );
    expect(result).toMatchObject({ bankedDays: 1, lpLossPerDecay: 150 });
  });

  it.each([
    ['DIAMOND', 28, 50],
    ['MASTER', 14, 75],
    ['GRANDMASTER', 14, 75],
    ['CHALLENGER', 14, 75],
  ])('preserves the official LoL cap and penalty for %s', (tier, cap, penalty) => {
    expect(calculateDecay([rank(tier, LOL_SOLO_QUEUE_TYPE)], [matchAt(0)], {
      queueType: LOL_SOLO_QUEUE_TYPE, ruleset: 'lol',
    }, now)).toMatchObject({ bankedDays: cap, maxBankedDays: cap, lpLossPerDecay: penalty });
  });
});
