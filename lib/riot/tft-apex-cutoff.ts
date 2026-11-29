import { fetchRiotApi, isRiotApiError } from '@/app/services/fetchRiotApi';
import { TFT_RANKED_QUEUE_TYPE } from '@/lib/decay/queues';
import type { RiotRegion } from '@/lib/decay/types';
import {
  APEX_PLATFORM_HOSTS,
  computeApexCutoffs,
  type RegionCutoffs,
} from '@/lib/riot/apex-cutoff';

type TftApexLeague = 'challenger' | 'grandmaster' | 'master';

interface LeagueEntryDTO {
  leaguePoints?: number;
}

interface LeagueListDTO {
  entries?: LeagueEntryDTO[];
}

/** Platform-host TFT apex league. `queue` defaults to ranked on Riot's side; we set it anyway. */
export function tftApexLeagueUrl(region: RiotRegion, league: TftApexLeague): string {
  const host = APEX_PLATFORM_HOSTS[region];
  if (!host) {
    throw new Error(`Unsupported region for TFT apex cutoff: ${region}`);
  }
  return `https://${host}.api.riotgames.com/tft/league/v1/${league}?queue=${TFT_RANKED_QUEUE_TYPE}`;
}

async function fetchTftLeagueLps(region: RiotRegion, league: TftApexLeague): Promise<number[]> {
  const result = await fetchRiotApi<LeagueListDTO>(tftApexLeagueUrl(region, league), {
    product: 'tft',
  });

  if (isRiotApiError(result)) {
    throw new Error(
      `Riot TFT apex fetch failed (${region}/${league}): status ${result.status}`
    );
  }

  return (result.entries ?? [])
    .map((entry) => entry.leaguePoints)
    .filter((lp): lp is number => typeof lp === 'number');
}

/**
 * Challenger and Grandmaster LP needed to climb on the TFT ranked ladder.
 * Uses the same slot rule as League: pass the last player who keeps the spot.
 */
export async function fetchTftRegionCutoffs(region: RiotRegion): Promise<RegionCutoffs> {
  const [challengerLps, grandmasterLps, masterLps] = await Promise.all([
    fetchTftLeagueLps(region, 'challenger'),
    fetchTftLeagueLps(region, 'grandmaster'),
    fetchTftLeagueLps(region, 'master'),
  ]);

  return computeApexCutoffs(challengerLps, grandmasterLps, masterLps);
}
