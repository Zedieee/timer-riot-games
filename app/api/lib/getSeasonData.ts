import { getRedisClient } from './redis';
import {
  getActiveAnnualCycleFixture,
  getOpenRanked2026Fixture,
  looksLikePatchHeuristicSeason,
} from '@/lib/riot/annual-cycle-fixture';
import { isLolSeasonManualLock } from '@/lib/riot/season-redis';
import {
  isRanked2026,
  RANKED_2026_CALENDAR,
  RANKED_2026_REFERENCE_END,
  withOfficialRankedCutoff,
} from '@/lib/riot/ranked-calendar';

type RedisClient = Awaited<ReturnType<typeof getRedisClient>>;

export interface Split {
  splitNumber: number;
  splitName: string | null;
  startDate: string;
  endDate: string;
}

export interface SeasonData {
  startDate: string;
  endDate: string;
  seasonName: string;
  splits?: Split[];
}

// Variables en memoria para desarrollo (por defecto, temporada 2026 de ejemplo con 3 splits)
let devSeasonStartDate = '2026-01-08T00:00:00Z';
let devSeasonEndDate = RANKED_2026_REFERENCE_END;
let devSeasonName = 'Season 2026';

const devSeasonSplits: Split[] = [
  {
    splitNumber: 1,
    splitName: 'For Demacia',
    startDate: '2026-01-08T00:00:00Z',
    endDate: '2026-04-30T23:59:59Z',
  },
  {
    splitNumber: 2,
    splitName: null,
    startDate: '2026-05-01T00:00:00Z',
    endDate: '2026-08-31T23:59:59Z',
  },
  {
    splitNumber: 3,
    splitName: null,
    startDate: '2026-09-01T00:00:00Z',
    endDate: RANKED_2026_REFERENCE_END,
  },
];

function readDevSeason(): SeasonData {
  return withOfficialRankedCutoff({
    startDate: devSeasonStartDate,
    endDate: devSeasonEndDate,
    seasonName: devSeasonName,
    splits: devSeasonSplits,
  });
}

async function readSeasonFromRedis(redis: RedisClient): Promise<SeasonData | null> {
  let startDate = await redis.get<string>('lol_season_start');
  let endDate = await redis.get<string>('lol_season_end');
  const seasonName = await redis.get<string>('lol_season_name');
  const splitsRaw = await redis.get('lol_season_splits');

  // Legacy keys written by older /api/update-season versions (UI never read these).
  if (!startDate) {
    startDate = await redis.get<string>('lol_season_start_date');
  }
  if (!endDate) {
    endDate = await redis.get<string>('lol_season_end_date');
  }

  let splits: Split[] | undefined;
  if (splitsRaw) {
    try {
      // Caso 1: Vercel KV / Upstash ya devuelven el JSON parseado
      if (Array.isArray(splitsRaw)) {
        splits = splitsRaw as Split[];
      } else if (typeof splitsRaw === 'object') {
        const maybeSplits = (splitsRaw as { splits?: unknown }).splits;
        if (Array.isArray(maybeSplits)) {
          splits = maybeSplits as Split[];
        }
      }
      // Caso 2: valor string que contiene JSON
      else if (typeof splitsRaw === 'string') {
        const parsed: unknown = JSON.parse(splitsRaw);

        if (Array.isArray(parsed)) {
          splits = parsed as Split[];
        } else if (
          parsed &&
          typeof parsed === 'object' &&
          Array.isArray((parsed as { splits?: unknown }).splits)
        ) {
          splits = (parsed as { splits: Split[] }).splits;
        }
      }
    } catch (e) {
      console.warn('⚠️ No se pudieron parsear los splits desde Redis (lol_season_splits):', e);
    }
  }

  if (startDate && endDate && seasonName && Date.parse(startDate) < Date.parse(endDate)) {
    return { startDate, endDate, seasonName, splits };
  }

  return null;
}

export async function getSeasonData(): Promise<SeasonData> {
  const now = new Date();
  const fixture = getActiveAnnualCycleFixture(now);
  const openRanked2026 = getOpenRanked2026Fixture(now);
  const isDev = !process.env.UPSTASH_REDIS_REST_URL && !process.env.KV_REST_API_URL;

  if (isDev) {
    console.log('🔧 Modo desarrollo: usando datos en memoria');
    return readDevSeason();
  }

  try {
    const redis = await getRedisClient();

    const fromRedis = await readSeasonFromRedis(redis);

    if (fromRedis && await isLolSeasonManualLock(redis)) {
      if (isRanked2026(fromRedis) || openRanked2026) {
        const lastSplit = fromRedis.splits?.find((split) =>
          split.splitNumber === RANKED_2026_CALENDAR.finalSplit
        );
        if (!isRanked2026(fromRedis) || fromRedis.endDate !== RANKED_2026_REFERENCE_END ||
            (lastSplit && lastSplit.endDate !== RANKED_2026_REFERENCE_END)) {
          console.warn('Stored LoL calendar differs from the official 2026 cutoff while manually locked');
        }
      }
      return fromRedis;
    }

    if (openRanked2026 && (!fromRedis || !isRanked2026(fromRedis))) {
      return openRanked2026;
    }
    if (fromRedis) {
      if (isRanked2026(fromRedis) && looksLikePatchHeuristicSeason(fromRedis) && fixture) {
        return fixture.season;
      }
      return withOfficialRankedCutoff(fromRedis);
    }
  } catch {
    console.warn('Unable to read the ranked calendar from Redis; using the last verified calendar');
  }

  // Synchronization and repairs are owned by cron and authenticated update routes.
  return fixture?.season ?? readDevSeason();
}

// Función para actualizar datos en desarrollo
export function updateDevSeasonData(startDate: string, endDate: string, seasonName: string, splits?: Split[]) {
  devSeasonStartDate = startDate;
  devSeasonEndDate = endDate;
  devSeasonName = seasonName;

  if (splits && splits.length > 0) {
    // Actualizar el contenido del array manteniendo la misma referencia
    devSeasonSplits.length = 0;
    devSeasonSplits.push(...splits);
  }
}

// Helper (ej. para scripts o panel admin) para serializar splits a Redis:
// Clave sugerida: "lol_season_splits" con el JSON.stringify(Split[])
