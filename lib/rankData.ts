// League of Legends Ranked System Data - 2025

export const RANKS = [
  'Iron IV', 'Iron III', 'Iron II', 'Iron I',
  'Bronze IV', 'Bronze III', 'Bronze II', 'Bronze I',
  'Silver IV', 'Silver III', 'Silver II', 'Silver I',
  'Gold IV', 'Gold III', 'Gold II', 'Gold I',
  'Platinum IV', 'Platinum III', 'Platinum II', 'Platinum I',
  'Emerald IV', 'Emerald III', 'Emerald II', 'Emerald I',
  'Diamond IV', 'Diamond III', 'Diamond II', 'Diamond I',
  'Master', 'Grandmaster', 'Challenger'
] as const;

export type Rank = typeof RANKS[number];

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

// LP needed per division (0-100 LP per division)
export const LP_PER_DIVISION = 100;

// Average LP gains/losses
export const AVG_LP_GAIN = 20; // Average LP gain per win
export const AVG_LP_LOSS = 18; // Average LP loss per defeat

// Calculate divisions between two ranks
export function getDivisionsBetween(currentRank: Rank, targetRank: Rank): number {
  const currentIndex = RANKS.indexOf(currentRank);
  const targetIndex = RANKS.indexOf(targetRank);
  return targetIndex - currentIndex;
}

// Get tier from rank (e.g., "Gold III" -> "Gold")
export function getTier(rank: Rank): string {
  if (rank.includes('Master') || rank.includes('Grandmaster') || rank.includes('Challenger')) {
    return rank;
  }
  return rank.split(' ')[0];
}

// Calculate games needed based on winrate
export function calculateGamesNeeded(
  lpNeeded: number,
  winrate: number
): { best: number; average: number; worst: number } {
  const lpGain = AVG_LP_GAIN;
  const lpLoss = AVG_LP_LOSS;
  
  // Expected LP per game based on winrate
  const expectedLpPerGame = (winrate / 100) * lpGain - ((100 - winrate) / 100) * lpLoss;
  
  // If winrate is too low (below ~47%), climbing becomes extremely difficult
  // We cap the calculations to prevent infinity/negative numbers
  if (expectedLpPerGame <= 0.5) {
    // At this winrate, climbing is nearly impossible - show very high numbers
    return {
      best: Math.ceil(lpNeeded / lpGain),
      average: Math.ceil(lpNeeded / 0.5), // Assuming barely positive LP gain
      worst: Math.ceil(lpNeeded / 0.3)
    };
  }
  
  // Average case
  const avgGames = Math.ceil(lpNeeded / expectedLpPerGame);
  
  // Best case (winning streak)
  const bestGames = Math.ceil(lpNeeded / lpGain);
  
  // Worst case (with bad luck)
  const worstLpPerGame = Math.max(0.3, expectedLpPerGame * 0.7); // Don't go below 0.3 LP per game
  const worstGames = Math.ceil(lpNeeded / worstLpPerGame);
  
  // Safety check: ensure numbers are reasonable (max 10000 games)
  return {
    best: Math.min(Math.max(bestGames, 1), 10000),
    average: Math.min(Math.max(avgGames, 1), 10000),
    worst: Math.min(Math.max(worstGames, 1), 10000)
  };
}

// Calculate success probability
export function calculateSuccessProbability(
  gamesNeeded: number,
  daysRemaining: number,
  winrate: number
): number {
  const gamesPerDay = gamesNeeded / daysRemaining;
  
  // Factors affecting success:
  // 1. Feasibility (games per day)
  let feasibilityScore = 100;
  if (gamesPerDay > 10) feasibilityScore = 20;
  else if (gamesPerDay > 7) feasibilityScore = 40;
  else if (gamesPerDay > 5) feasibilityScore = 60;
  else if (gamesPerDay > 3) feasibilityScore = 80;
  
  // 2. Winrate quality
  let winrateScore = winrate;
  if (winrate < 48) winrateScore = winrate * 0.7; // Penalize low winrate
  
  // Combined probability
  const probability = (feasibilityScore * 0.4 + winrateScore * 0.6);
  
  return Math.min(Math.max(probability, 5), 95); // Between 5% and 95%
}
