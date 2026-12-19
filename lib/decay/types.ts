import type { DecayQueueMode } from './queues';

export type RiotRegion =
  | "NA"
  | "EUW"
  | "EUNE"
  | "KR"
  | "BR"
  | "OCE"
  | "JP"
  | "LAN"
  | "LAS"
  | "RU"
  | "TR";

export type RankData = {
  queueType: string;
  tier: string;
  rank: string;
  leaguePoints: number;
  wins: number;
  losses: number;
};

export type MatchSummary = {
  matchId: string;
  timestamp: number;
};

export type DecayConfig = {
  bankedDaysPerMatch: number;
  maxBankedDays: number;
  initialDays: number;
  lpLossPerDecay: number;
};

export type DecayResult = {
  isDecayEligible: boolean;
  isCurrentlyDecaying: boolean;
  bankedDays: number;
  maxBankedDays: number;
  daysUntilDecay: number;
  lpLossPerDecay: number;
  lastMatchAt: number | null;
  daysSinceLastGame: number;
  tier: string | null;
  leaguePoints: number | null;
};

export type MatchHistoryStatus = "complete" | "partial" | "empty" | "unavailable";

export type DecayApiResponse = {
  puuid: string;
  gameName: string;
  tagLine: string;
  region: string;
  regionServer: string;
  queueMode: DecayQueueMode;
  rankData: RankData[];
  matchHistory: MatchSummary[];
  historyStatus?: MatchHistoryStatus;
  decay: DecayResult | null;
  fetchedAt: number;
};

export type SavedDecayAccount = {
  puuid: string;
  gameName: string;
  tagLine: string;
  region: RiotRegion;
  regionServer: string;
  queueMode: DecayQueueMode;
  cachedData: DecayApiResponse;
  savedAt: number;
};
