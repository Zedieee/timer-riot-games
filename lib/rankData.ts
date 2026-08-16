// League of Legends Ranked climb math

export const RANKS = [
  'Iron IV', 'Iron III', 'Iron II', 'Iron I',
  'Bronze IV', 'Bronze III', 'Bronze II', 'Bronze I',
  'Silver IV', 'Silver III', 'Silver II', 'Silver I',
  'Gold IV', 'Gold III', 'Gold II', 'Gold I',
  'Platinum IV', 'Platinum III', 'Platinum II', 'Platinum I',
  'Emerald IV', 'Emerald III', 'Emerald II', 'Emerald I',
  'Diamond IV', 'Diamond III', 'Diamond II', 'Diamond I',
  'Master', 'Grandmaster', 'Challenger',
] as const;

export type Rank = (typeof RANKS)[number];

export const TIER_COLORS: Record<string, string> = {
  Iron: '#5C5C5C',
  Bronze: '#CD7F32',
  Silver: '#C0C0C0',
  Gold: '#FFD700',
  Platinum: '#00CED1',
  Emerald: '#50C878',
  Diamond: '#B9F2FF',
  Master: '#9D4EDD',
  Grandmaster: '#FF4655',
  Challenger: '#F4E5C2',
};

export const LP_PER_DIVISION = 100;

/** Defaults when the player has not set custom LP swings. */
export const AVG_LP_GAIN = 20;
export const AVG_LP_LOSS = 18;

/** Fallback apex cutoffs when Supabase has no snapshot yet. */
export const FALLBACK_GM_CUTOFF = 400;
export const FALLBACK_CHALLENGER_CUTOFF = 800;

export function isApexRank(rank: Rank): boolean {
  return rank === 'Master' || rank === 'Grandmaster' || rank === 'Challenger';
}

export function getDivisionsBetween(currentRank: Rank, targetRank: Rank): number {
  return RANKS.indexOf(targetRank) - RANKS.indexOf(currentRank);
}

export function getTier(rank: Rank): string {
  if (isApexRank(rank)) return rank;
  return rank.split(' ')[0];
}

/** Map Riot league-v4 tier + division into our Rank union. */
export function riotTierToRank(tier: string, division: string): Rank | null {
  const normalizedTier = tier.trim().toUpperCase();
  const div = division.trim().toUpperCase();

  if (normalizedTier === 'MASTER') return 'Master';
  if (normalizedTier === 'GRANDMASTER') return 'Grandmaster';
  if (normalizedTier === 'CHALLENGER') return 'Challenger';

  const tierName =
    normalizedTier.charAt(0) + normalizedTier.slice(1).toLowerCase();
  const roman =
    div === 'IV' || div === 'III' || div === 'II' || div === 'I' ? div : null;
  if (!roman) return null;

  const candidate = `${tierName} ${roman}` as Rank;
  return RANKS.includes(candidate) ? candidate : null;
}

export interface ApexCutoffs {
  grandmaster: number | null;
  challenger: number | null;
}

export interface LpNeededResult {
  lpNeeded: number;
  /** Human-readable note (e.g. which cutoff was used). */
  note: string | null;
  usedFallbackCutoff: boolean;
}

/**
 * LP required to go from current → target.
 * Below Master: 100 LP per division.
 * Apex: uses live GM / Challenger cutoffs (Master LP ladder).
 */
export function calculateLpNeeded(options: {
  currentRank: Rank;
  currentLP: number;
  targetRank: Rank;
  cutoffs?: ApexCutoffs;
}): LpNeededResult {
  const { currentRank, targetRank } = options;
  const currentLP = Math.max(0, options.currentLP);
  const currentIndex = RANKS.indexOf(currentRank);
  const targetIndex = RANKS.indexOf(targetRank);

  if (targetIndex <= currentIndex && !(isApexRank(currentRank) && isApexRank(targetRank))) {
    // Same non-apex or going down — caller should validate. Still handle apex LP climb.
    if (targetIndex < currentIndex) {
      return { lpNeeded: 0, note: 'Target is not above current rank', usedFallbackCutoff: false };
    }
  }

  if (targetIndex < currentIndex) {
    return { lpNeeded: 0, note: 'Target is below current rank', usedFallbackCutoff: false };
  }

  const gmCutoff =
    options.cutoffs?.grandmaster && options.cutoffs.grandmaster > 0
      ? options.cutoffs.grandmaster
      : FALLBACK_GM_CUTOFF;
  const challCutoff =
    options.cutoffs?.challenger && options.cutoffs.challenger > 0
      ? options.cutoffs.challenger
      : FALLBACK_CHALLENGER_CUTOFF;
  const usedFallbackCutoff =
    (targetRank === 'Grandmaster' &&
      !(options.cutoffs?.grandmaster && options.cutoffs.grandmaster > 0)) ||
    (targetRank === 'Challenger' &&
      !(options.cutoffs?.challenger && options.cutoffs.challenger > 0));

  const masterIndex = RANKS.indexOf('Master');

  // Both in apex: climb by LP toward the target cutoff (or 0 if already there).
  if (isApexRank(currentRank) && isApexRank(targetRank)) {
    if (targetRank === 'Master') {
      return { lpNeeded: 0, note: null, usedFallbackCutoff: false };
    }
    const targetLp = targetRank === 'Grandmaster' ? gmCutoff : challCutoff;
    const lpNeeded = Math.max(0, targetLp - currentLP);
    return {
      lpNeeded,
      note: `Needs ${targetLp} LP for ${targetRank} on this server`,
      usedFallbackCutoff,
    };
  }

  // Target is below Master (division climb only).
  if (targetIndex < masterIndex) {
    const divisionsBetween = targetIndex - currentIndex;
    const lpToNextDivision = LP_PER_DIVISION - Math.min(currentLP, LP_PER_DIVISION);
    const lpNeeded =
      divisionsBetween <= 0
        ? 0
        : lpToNextDivision + (divisionsBetween - 1) * LP_PER_DIVISION;
    return { lpNeeded, note: null, usedFallbackCutoff: false };
  }

  // Target is Master / GM / Challenger — first reach Master (0 LP), then apex LP.
  let lpToMaster = 0;
  if (currentIndex < masterIndex) {
    const divisionsToMaster = masterIndex - currentIndex;
    const lpToNextDivision = LP_PER_DIVISION - Math.min(currentLP, LP_PER_DIVISION);
    lpToMaster =
      lpToNextDivision + Math.max(0, divisionsToMaster - 1) * LP_PER_DIVISION;
  }

  if (targetRank === 'Master') {
    return {
      lpNeeded: lpToMaster,
      note: lpToMaster > 0 ? 'LP to promote into Master' : null,
      usedFallbackCutoff: false,
    };
  }

  const apexTargetLp = targetRank === 'Grandmaster' ? gmCutoff : challCutoff;
  // Enter Master at ~0 LP, then grind to the cutoff.
  const lpNeeded = lpToMaster + apexTargetLp;

  return {
    lpNeeded,
    note: `Includes ${apexTargetLp} LP Master ladder for ${targetRank}`,
    usedFallbackCutoff,
  };
}

export function calculateGamesNeeded(
  lpNeeded: number,
  winrate: number,
  lpGain: number = AVG_LP_GAIN,
  lpLoss: number = AVG_LP_LOSS
): { best: number; average: number; worst: number } {
  const gain = Math.max(1, lpGain);
  const loss = Math.max(0, lpLoss);
  const wr = Math.min(100, Math.max(0, winrate)) / 100;

  const expectedLpPerGame = wr * gain - (1 - wr) * loss;

  if (expectedLpPerGame <= 0.5) {
    return {
      best: Math.ceil(lpNeeded / gain),
      average: Math.ceil(lpNeeded / 0.5),
      worst: Math.ceil(lpNeeded / 0.3),
    };
  }

  const avgGames = Math.ceil(lpNeeded / expectedLpPerGame);
  const bestGames = Math.ceil(lpNeeded / gain);
  const worstLpPerGame = Math.max(0.3, expectedLpPerGame * 0.7);
  const worstGames = Math.ceil(lpNeeded / worstLpPerGame);

  return {
    best: Math.min(Math.max(bestGames, 1), 10000),
    average: Math.min(Math.max(avgGames, 1), 10000),
    worst: Math.min(Math.max(worstGames, 1), 10000),
  };
}

export function calculateSuccessProbability(
  gamesNeeded: number,
  daysRemaining: number,
  winrate: number
): number {
  const gamesPerDay = gamesNeeded / Math.max(daysRemaining, 1);

  let feasibilityScore = 100;
  if (gamesPerDay > 10) feasibilityScore = 20;
  else if (gamesPerDay > 7) feasibilityScore = 40;
  else if (gamesPerDay > 5) feasibilityScore = 60;
  else if (gamesPerDay > 3) feasibilityScore = 80;

  let winrateScore = winrate;
  if (winrate < 48) winrateScore = winrate * 0.7;

  const probability = feasibilityScore * 0.4 + winrateScore * 0.6;
  return Math.min(Math.max(probability, 5), 95);
}
