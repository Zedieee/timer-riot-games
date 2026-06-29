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

/**
 * The cutoff for an apex tier is the lowest LP among its players: that is the
 * LP a player needs to break into Challenger / Grandmaster.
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

function apexPath(tier: ApexTier): string {
  return tier === 'challenger' ? 'challengerleagues' : 'grandmasterleagues';
}

/**
 * Fetch the live LP cutoff for a region's apex tier from the Riot League API.
 */
export async function fetchApexCutoff(
  region: RiotRegion,
  tier: ApexTier,
  queue: string = RANKED_SOLO_QUEUE
): Promise<CutoffResult | null> {
  const host = APEX_PLATFORM_HOSTS[region];
  if (!host) {
    throw new Error(`Unsupported region for apex cutoff: ${region}`);
  }

  const url = `https://${host}.api.riotgames.com/lol/league/v4/${apexPath(
    tier
  )}/by-queue/${queue}`;

  const result = await fetchRiotApi<LeagueListDTO>(url);

  if (isRiotApiError(result)) {
    throw new Error(
      `Riot apex fetch failed (${region}/${tier}): status ${result.status}`
    );
  }

  return computeCutoff(result.entries);
}
