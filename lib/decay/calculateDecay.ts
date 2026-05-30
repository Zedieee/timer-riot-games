import type { DecayConfig, DecayResult, MatchSummary, RankData } from "./types";

const MS_PER_DAY = 1000 * 60 * 60 * 24;

const NO_DECAY_TIERS = new Set([
  "IRON",
  "BRONZE",
  "SILVER",
  "GOLD",
  "PLATINUM",
  "EMERALD",
]);

const DECAY_CONFIG: Record<string, DecayConfig> = {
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

function daysBetween(fromMs: number, toMs: number): number {
  return Math.floor((toMs - fromMs) / MS_PER_DAY);
}

function getDecayConfig(tier: string): DecayConfig | null {
  return DECAY_CONFIG[tier.toUpperCase()] ?? null;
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

/**
 * Simulates Riot's banked-days decay system using ranked solo queue match timestamps.
 *
 * Rules (Diamond+):
 * - Entering the tier grants initialDays of banked protection.
 * - Each ranked game adds bankedDaysPerMatch (capped at maxBankedDays).
 * - Each calendar day without playing consumes 1 banked day.
 * - At 0 banked days, LP is lost daily (lpLossPerDecay).
 */
export function calculateDecay(
  rankData: RankData[],
  matchHistory: MatchSummary[],
  nowMs: number = Date.now()
): DecayResult {
  const soloQueue = rankData.find((q) => q.queueType === "RANKED_SOLO_5x5");

  if (!soloQueue) {
    return emptyDecayResult();
  }

  const tier = soloQueue.tier.toUpperCase();

  if (NO_DECAY_TIERS.has(tier)) {
    return emptyDecayResult({
      tier,
      leaguePoints: soloQueue.leaguePoints,
      bankedDays: Infinity,
      maxBankedDays: Infinity,
      daysUntilDecay: Infinity,
    });
  }

  const config = getDecayConfig(tier);
  if (!config) {
    return emptyDecayResult({ tier, leaguePoints: soloQueue.leaguePoints });
  }

  const { maxBankedDays, bankedDaysPerMatch, initialDays, lpLossPerDecay } =
    config;

  if (matchHistory.length === 0) {
    return {
      isDecayEligible: true,
      isCurrentlyDecaying: true,
      bankedDays: 0,
      maxBankedDays,
      daysUntilDecay: 0,
      lpLossPerDecay,
      lastMatchAt: null,
      daysSinceLastGame: Infinity,
      tier,
      leaguePoints: soloQueue.leaguePoints,
    };
  }

  const sortedMatches = [...matchHistory].sort(
    (a, b) => a.timestamp - b.timestamp
  );

  const oldestMatch = sortedMatches[0];
  const latestMatch = sortedMatches[sortedMatches.length - 1];

  // Start with full initial protection at the oldest visible match window.
  let bankedDays = initialDays;
  let cursor = oldestMatch.timestamp;

  for (const match of sortedMatches) {
    const idleDays = daysBetween(cursor, match.timestamp);
    bankedDays = Math.max(0, bankedDays - idleDays);
    bankedDays = Math.min(maxBankedDays, bankedDays + bankedDaysPerMatch);
    cursor = match.timestamp;
  }

  const daysSinceLastGame = daysBetween(latestMatch.timestamp, nowMs);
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
    leaguePoints: soloQueue.leaguePoints,
  };
}
