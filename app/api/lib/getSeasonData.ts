import { getRedisClient } from './redis';
import { syncLolSchedule } from '@/lib/riot/sync-to-redis';
import {
  getActiveAnnualCycleFixture,
  looksLikePatchHeuristicSeason,
} from '@/lib/riot/annual-cycle-fixture';
import {
  isLolSeasonManualLock,
  writeDerivedLolSeason,
} from '@/lib/riot/season-redis';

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
let devSeasonEndDate = '2027-01-08T00:00:00Z';
let devSeasonName = 'Season 15 - Trials of Twilight';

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
    endDate: '2027-01-08T00:00:00Z',
  },
];

async function fetchSeasonDataFromAI(): Promise<SeasonData> {
  const PERPLEXITY_API_KEY = process.env.PERPLEXITY_API_KEY;

  if (!PERPLEXITY_API_KEY) {
    console.warn('⚠️ PERPLEXITY_API_KEY no configurada, usando datos por defecto');
    return {
      startDate: devSeasonStartDate,
      endDate: devSeasonEndDate,
      seasonName: devSeasonName,
      splits: devSeasonSplits,
    };
  }

  try {
    const response = await fetch('https://api.perplexity.ai/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${PERPLEXITY_API_KEY}`
      },
      body: JSON.stringify({
        model: 'sonar',
        messages: [
          {
            role: 'system',
            content: 'You are a League of Legends expert. Search the official Riot Games website and recent announcements for accurate ranked season dates. Today is ' + new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
          },
          {
            role: 'user',
            content: `Search for the COMPLETE League of Legends Season 2025 ranked season dates (NOT splits, the FULL season):

IMPORTANT: I need the dates for the ENTIRE Season 2025, not individual splits.
- Season 2025 started around January 2025
- Season 2025 will end around November/December 2025

Search these sources:
1. Official League of Legends website (leagueoflegends.com)
2. Riot Games official announcements
3. Recent news about Season 2025 ranked

Respond ONLY with this exact JSON format (no explanations):
{
  "startDate": "2025-01-09T00:00:00Z",
  "endDate": "2025-11-XX or 2025-12-XX",
  "seasonName": "Season 2025"
}

If you find Split dates instead of Season dates, ignore them and search for the full season.`
          }
        ],
        temperature: 0.1,
        max_tokens: 300
      })
    });

    if (!response.ok) {
      throw new Error(`Perplexity API error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || '';

    // Intentar parsear JSON directamente
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        if (parsed.startDate && parsed.endDate && parsed.seasonName) {
          console.log('✅ Datos parseados de Perplexity:', parsed);
          return parsed;
        }
      }
    } catch {
      console.warn('⚠️ Error parseando JSON de Perplexity, usando regex fallback');
    }

    // Fallback: extraer con regex
    const startMatch = content.match(/startDate["\s:]+([0-9T:\-Z]+)/i);
    const endMatch = content.match(/endDate["\s:]+([0-9T:\-Z]+)/i);
    const seasonMatch = content.match(/seasonName["\s:]+([^",\n]+)/i);

    if (startMatch && endMatch && seasonMatch) {
      return {
        startDate: startMatch[1],
        endDate: endMatch[1],
        seasonName: seasonMatch[1].trim()
      };
    }

    throw new Error('No se pudieron extraer las fechas de la respuesta');
  } catch (error) {
    console.error('❌ Error obteniendo datos de Perplexity:', error);
    return {
      startDate: devSeasonStartDate,
      endDate: devSeasonEndDate,
      seasonName: devSeasonName,
      splits: devSeasonSplits,
    };
  }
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

  if (startDate && endDate && seasonName) {
    return { startDate, endDate, seasonName, splits };
  }

  return null;
}

export async function getSeasonData(): Promise<SeasonData> {
  const isDev = !process.env.UPSTASH_REDIS_REST_URL && !process.env.KV_REST_API_URL;

  if (isDev) {
    console.log('🔧 Modo desarrollo: usando datos en memoria');
    return {
      startDate: devSeasonStartDate,
      endDate: devSeasonEndDate,
      seasonName: devSeasonName,
      splits: devSeasonSplits,
    };
  }

  try {
    const redis = await getRedisClient();

    const fromRedis = await readSeasonFromRedis(redis);
    const fixture = getActiveAnnualCycleFixture();

    // Heal stale patch-heuristic Redis data (generic "2026 Split N" + wrong dates)
    // with the checked-in wiki Annual Cycle fixture. Skips if manual lock is on.
    if (
      fixture &&
      looksLikePatchHeuristicSeason(fromRedis) &&
      !(await isLolSeasonManualLock(redis))
    ) {
      console.log(
        `♻️ Replacing patch-heuristic season data with wiki fixture (${fixture.year})`
      );
      try {
        await writeDerivedLolSeason(redis, fixture.season);
        await redis.set(
          'lol_schedule_signature',
          JSON.stringify({ source: 'fixture', season: fixture.season })
        );
        await redis.set('lol_schedule_source_url', fixture.sourceUrl);
      } catch (writeError) {
        console.warn('⚠️ Could not persist wiki fixture to Redis:', writeError);
      }
      return {
        startDate: fixture.season.startDate,
        endDate: fixture.season.endDate,
        seasonName: fixture.season.seasonName,
        splits: fixture.season.splits,
      };
    }

    if (fromRedis) {
      console.log('✅ Datos obtenidos de Redis');
      return fromRedis;
    }

    if (fixture) {
      console.log(`✅ Using checked-in wiki fixture (${fixture.year})`);
      try {
        await writeDerivedLolSeason(redis, fixture.season);
      } catch {
        // read-only fallback is fine
      }
      return {
        startDate: fixture.season.startDate,
        endDate: fixture.season.endDate,
        seasonName: fixture.season.seasonName,
        splits: fixture.season.splits,
      };
    }

    // Sin datos en Redis: sincronizar una vez desde el patch schedule oficial de Riot
    console.log('⚠️ No hay datos en Redis, sincronizando desde Riot...');
    try {
      const { season } = await syncLolSchedule(redis);
      if (season) {
        return {
          startDate: season.startDate,
          endDate: season.endDate,
          seasonName: season.seasonName,
          splits: season.splits,
        };
      }
    } catch (syncError) {
      console.error('❌ Error sincronizando desde Riot:', syncError);
    }

    // Fallback de emergencia (Perplexity), solo si Riot falla
    return fetchSeasonDataFromAI();
  } catch (error) {
    console.error('❌ Error obteniendo datos:', error);
    return fetchSeasonDataFromAI();
  }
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
