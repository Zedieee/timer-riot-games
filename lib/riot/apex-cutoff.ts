import { fetchRiotApi, isRiotApiError } from '@/app/services/fetchRiotApi';
import type { RiotRegion } from '@/lib/decay/types';

export type ApexTier = 'challenger' | 'grandmaster';

export const RANKED_SOLO_QUEUE = 'RANKED_SOLO_5x5';

// League-v4 apex endpoints are served from the platform host (not the continent).
export const APEX_PLATFORM_HOSTS: Record<RiotRegion, string> = {
  NA: 'na1',
  EUW: 'euw1',
  EUNE: 'eun1',
  KR: 'kr',
  BR: 'br1',
  OCE: 'oc1',
  JP: 'jp1',
  LAN: 'la1',
  LAS: 'la2',
  RU: 'ru',
  TR: 'tr1',
};

interface LeagueEntryDTO {
  leaguePoints?: number;
}

interface LeagueListDTO {
  tier?: string;
  queue?: string;
  entries?: LeagueEntryDTO[];
}

export interface CutoffResult {
  cutoffLp: number;
  playerCount: number;
}

export interface RegionCutoffs {
  challenger: CutoffResult | null;
  grandmaster: CutoffResult | null;
}

type ApexLeague = 'challenger' | 'grandmaster' | 'master';

const LEAGUE_PATH: Record<ApexLeague, string> = {
  challenger: 'challengerleagues',
  grandmaster: 'grandmasterleagues',
  master: 'masterleagues',
};

/**
 * Legacy helper: the lowest LP among a set of entries. Kept for reference, but
 * it is NOT a reliable cutoff because Riot keeps decayed players in the apex
 * league until the periodic re-bucketing, which drags the minimum down.
 */
export function computeCutoff(
  entries: ReadonlyArray<{ leaguePoints?: number }> | undefined
): CutoffResult | null {
  if (!entries || entries.length === 0) {
    return null;
  }

  let min = Number.POSITIVE_INFINITY;
  let count = 0;

  for (const entry of entries) {
    if (typeof entry.leaguePoints === 'number') {
      count += 1;
      if (entry.leaguePoints < min) {
        min = entry.leaguePoints;
      }
    }
  }

  if (count === 0 || !Number.isFinite(min)) {
    return null;
  }

  return { cutoffLp: min, playerCount: count };
}

/**
 * Compute apex cutoffs the way ladder sites do.
 *
 * Apex tiers (Challenger / Grandmaster) are *capped* by slot count, not by a
 * fixed LP value: the top N players by LP are Challenger, the next M are
 * Grandmaster. Riot does not demote decayed players instantly, so simply taking
 * the minimum LP of the Challenger league is wrong.
 *
 * Instead we merge every apex player (Challenger + Grandmaster + Master) into a
 * single ladder sorted by LP descending and read the LP at the slot boundary:
 *   - Challenger cutoff  = LP at rank (challengerSlots)
 *   - Grandmaster cutoff = LP at rank (challengerSlots + grandmasterSlots)
 *
 * The slot counts are taken from the current league sizes returned by Riot.
 */
export function computeApexCutoffs(
  challengerLps: ReadonlyArray<number>,
  grandmasterLps: ReadonlyArray<number>,
  masterLps: ReadonlyArray<number>
): RegionCutoffs {
  const challengerSlots = challengerLps.length;
  const grandmasterSlots = grandmasterLps.length;

  const combined = [...challengerLps, ...grandmasterLps, ...masterLps].sort(
    (a, b) => b - a
  );

  if (combined.length === 0) {
    return { challenger: null, grandmaster: null };
  }

  const lpAtRank = (rank: number): number => {
    const index = Math.min(Math.max(rank, 1), combined.length) - 1;
    return combined[index];
  };

  const challenger =
    challengerSlots > 0
      ? { cutoffLp: lpAtRank(challengerSlots), playerCount: challengerSlots }
      : null;

  const grandmaster =
    grandmasterSlots > 0
      ? {
          cutoffLp: lpAtRank(challengerSlots + grandmasterSlots),
          playerCount: grandmasterSlots,
        }
      : null;

  return { challenger, grandmaster };
}

function apexHost(region: RiotRegion): string {
  const host = APEX_PLATFORM_HOSTS[region];
  if (!host) {
    throw new Error(`Unsupported region for apex cutoff: ${region}`);
  }
  return host;
}

async function fetchLeagueLps(
  region: RiotRegion,
  league: ApexLeague,
  queue: string
): Promise<number[]> {
  const host = apexHost(region);
  const url = `https://${host}.api.riotgames.com/lol/league/v4/${LEAGUE_PATH[league]}/by-queue/${queue}`;

  const result = await fetchRiotApi<LeagueListDTO>(url);

  if (isRiotApiError(result)) {
    throw new Error(
      `Riot apex fetch failed (${region}/${league}): status ${result.status}`
    );
  }

  return (result.entries ?? [])
    .map((entry) => entry.leaguePoints)
    .filter((lp): lp is number => typeof lp === 'number');
}

/**
 * Fetch both apex cutoffs for a region in one pass (Challenger + Grandmaster),
 * pulling the Master league too so the Grandmaster boundary is accurate.
 */
export async function fetchRegionCutoffs(
  region: RiotRegion,
  queue: string = RANKED_SOLO_QUEUE
): Promise<RegionCutoffs> {
  const [challengerLps, grandmasterLps, masterLps] = await Promise.all([
    fetchLeagueLps(region, 'challenger', queue),
    fetchLeagueLps(region, 'grandmaster', queue),
    fetchLeagueLps(region, 'master', queue),
  ]);

  return computeApexCutoffs(challengerLps, grandmasterLps, masterLps);
}

/**
 * Fetch the live LP cutoff for a single region/tier. Prefer
 * {@link fetchRegionCutoffs} when you need both tiers to avoid fetching the
 * (large) Master league twice.
 */
export async function fetchApexCutoff(
  region: RiotRegion,
  tier: ApexTier,
  queue: string = RANKED_SOLO_QUEUE
): Promise<CutoffResult | null> {
  const cutoffs = await fetchRegionCutoffs(region, queue);
  return tier === 'challenger' ? cutoffs.challenger : cutoffs.grandmaster;
}
