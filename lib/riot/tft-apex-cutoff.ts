import { fetchRiotApi, isRiotApiError } from '@/app/services/fetchRiotApi';
import { TFT_RANKED_QUEUE_TYPE } from '@/lib/decay/queues';
import type { RiotRegion } from '@/lib/decay/types';
import {
  APEX_PLATFORM_HOSTS,
  computeApexCutoffs,
  type RegionCutoffs,
} from '@/lib/riot/apex-cutoff';

type TftApexLeague = 'challenger' | 'grandmaster' | 'master';

interface LeagueListDTO {
  tier?: string;
  queue?: string;
  entries?: Array<{ leaguePoints?: number }>;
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

  if (
    !Array.isArray(result?.entries) ||
    (result.tier && result.tier !== league.toUpperCase()) ||
    (result.queue && result.queue !== TFT_RANKED_QUEUE_TYPE)
  ) {
    throw new Error(`Unexpected TFT ranked league response (${region}/${league})`);
  }
  return result.entries.map((entry) => {
    if (typeof entry?.leaguePoints !== 'number' || !Number.isSafeInteger(entry.leaguePoints)) {
      throw new Error(`Invalid TFT ranked LP (${region}/${league})`);
    }
    return entry.leaguePoints;
  });
}

/**
 * Estimate the TFT ranked boundary using occupied spots returned by Riot.
 * Regional quotas and promotion eligibility are distinct from this estimate.
 */
export async function fetchTftRegionCutoffs(region: RiotRegion): Promise<RegionCutoffs> {
  const [challengerLps, grandmasterLps, masterLps] = await Promise.all([
    fetchTftLeagueLps(region, 'challenger'),
    fetchTftLeagueLps(region, 'grandmaster'),
    fetchTftLeagueLps(region, 'master'),
  ]);

  return computeApexCutoffs(challengerLps, grandmasterLps, masterLps);
}
