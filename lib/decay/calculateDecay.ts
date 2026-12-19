import type { DecayConfig, DecayResult, MatchSummary, RankData } from './types';
import type { DecayRuleset } from './queues';

const MS_PER_DAY = 1000 * 60 * 60 * 24;

const LOL_NO_DECAY_TIERS = new Set([
  'IRON',
  'BRONZE',
  'SILVER',
  'GOLD',
  'PLATINUM',
  'EMERALD',
]);

/** TFT: LP decay only applies at Master and above (Diamond is protected). */
const TFT_NO_DECAY_TIERS = new Set([
  'IRON',
  'BRONZE',
  'SILVER',
  'GOLD',
  'PLATINUM',
  'EMERALD',
  'DIAMOND',
]);

const LOL_DECAY_CONFIG: Record<string, DecayConfig> = {
  DIAMOND: {
    bankedDaysPerMatch: 7,
    maxBankedDays: 28,
    initialDays: 28,
    lpLossPerDecay: 50,
  },
  MASTER: {
    bankedDaysPerMatch: 1,
    maxBankedDays: 14,
    initialDays: 14,
    lpLossPerDecay: 75,
  },
  GRANDMASTER: {
    bankedDaysPerMatch: 1,
    maxBankedDays: 14,
    initialDays: 14,
    lpLossPerDecay: 75,
  },
  CHALLENGER: {
    bankedDaysPerMatch: 1,
    maxBankedDays: 14,
    initialDays: 14,
    lpLossPerDecay: 75,
  },
};

const TFT_DECAY_CONFIG: Record<string, DecayConfig> = {
  MASTER: {
    bankedDaysPerMatch: 1,
    maxBankedDays: 14,
    initialDays: 0,
    lpLossPerDecay: 50,
  },
  GRANDMASTER: {
    bankedDaysPerMatch: 1,
    maxBankedDays: 14,
    initialDays: 0,
    lpLossPerDecay: 150,
  },
  CHALLENGER: {
    bankedDaysPerMatch: 1,
    maxBankedDays: 14,
    initialDays: 0,
    lpLossPerDecay: 250,
  },
};

function daysBetween(fromMs: number, toMs: number): number {
  return Math.floor((toMs - fromMs) / MS_PER_DAY);
}

function emptyDecayResult(overrides: Partial<DecayResult> = {}): DecayResult {
  return {
    isDecayEligible: false,
    isCurrentlyDecaying: false,
    bankedDays: 0,
    maxBankedDays: 0,
    daysUntilDecay: 0,
    lpLossPerDecay: 0,
    lastMatchAt: null,
    daysSinceLastGame: 0,
    tier: null,
    leaguePoints: null,
    ...overrides,
  };
}

export interface CalculateDecayOptions {
  queueType: string;
  ruleset: DecayRuleset;
}

/**
 * Simulates Riot's banked inactivity decay using ranked match timestamps.
 *
 * LoL (Solo/Flex) — Diamond+:
 * - Entering the tier grants initial banked days.
 * - Each ranked game adds banked days (capped).
 * - Riot removes one banked day on its daily decay event. The exact server
 *   schedule and the promotion match are not supplied by the match API.
 *
 * TFT — Master+ only (per Riot FAQ):
 * - Bank up to 14 games; 1 banked game is removed at each daily decay event.
 * - LP loss: Master −50, Grandmaster −150, Challenger −250.
 */
export function calculateDecay(
  rankData: RankData[],
  matchHistory: MatchSummary[],
  options: CalculateDecayOptions,
  nowMs: number = Date.now()
): DecayResult {
  const queueEntry = rankData.find((q) => q.queueType === options.queueType);

  if (!queueEntry) {
    return emptyDecayResult();
  }

  const tier = queueEntry.tier.toUpperCase();
  const noDecayTiers =
    options.ruleset === 'tft' ? TFT_NO_DECAY_TIERS : LOL_NO_DECAY_TIERS;
  const decayConfigTable =
    options.ruleset === 'tft' ? TFT_DECAY_CONFIG : LOL_DECAY_CONFIG;

  if (noDecayTiers.has(tier)) {
    return emptyDecayResult({
      tier,
      leaguePoints: queueEntry.leaguePoints,
      bankedDays: Infinity,
      maxBankedDays: Infinity,
      daysUntilDecay: Infinity,
    });
  }

  const config = decayConfigTable[tier];
  if (!config) {
    return emptyDecayResult({ tier, leaguePoints: queueEntry.leaguePoints });
  }

  const { maxBankedDays, bankedDaysPerMatch, initialDays, lpLossPerDecay } = config;

  if (matchHistory.length === 0) {
    return {
      isDecayEligible: true,
      isCurrentlyDecaying: false,
      bankedDays: 0,
      maxBankedDays,
      daysUntilDecay: 0,
      lpLossPerDecay,
      lastMatchAt: null,
      daysSinceLastGame: Infinity,
      tier,
      leaguePoints: queueEntry.leaguePoints,
    };
  }

  const sortedMatches = [...matchHistory].sort(
    (a, b) => a.timestamp - b.timestamp
  );

  const oldestMatch = sortedMatches[0];
  const latestMatch = sortedMatches[sortedMatches.length - 1];

  // Use one consistent 24-hour phase for the whole estimate. Anchoring the
  // model at the latest ranked match preserves elapsed time since that match.
  const decayCycle = (time: number) => daysBetween(latestMatch.timestamp, time);
  let bankedDays = initialDays;
  let cursor = decayCycle(oldestMatch.timestamp);

  for (const match of sortedMatches) {
    const matchCycle = decayCycle(match.timestamp);
    const idleDays = matchCycle - cursor;
    bankedDays = Math.max(0, bankedDays - idleDays);
    bankedDays = Math.min(maxBankedDays, bankedDays + bankedDaysPerMatch);
    cursor = matchCycle;
  }

  const daysSinceLastGame = Math.max(0, decayCycle(nowMs));
  bankedDays = Math.max(0, bankedDays - daysSinceLastGame);

  const isCurrentlyDecaying = bankedDays <= 0;

  return {
    isDecayEligible: true,
    isCurrentlyDecaying,
    bankedDays,
    maxBankedDays,
    daysUntilDecay: bankedDays,
    lpLossPerDecay,
    lastMatchAt: latestMatch.timestamp,
    daysSinceLastGame,
    tier,
    leaguePoints: queueEntry.leaguePoints,
  };
}