import { getRedisClient } from './redis';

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

    const startDate = await redis.get<string>('lol_season_start');
    const endDate = await redis.get<string>('lol_season_end');
    const seasonName = await redis.get<string>('lol_season_name');
    const splitsRaw = await redis.get('lol_season_splits');

    let splits: Split[] | undefined;
    if (splitsRaw) {
      try {
        // Caso 1: Vercel KV / Upstash ya devuelven el JSON parseado
        if (Array.isArray(splitsRaw)) {
          splits = splitsRaw as Split[];
        } else if (typeof splitsRaw === 'object' && (splitsRaw as any) !== null) {
          const maybeSplits = (splitsRaw as any).splits;
          if (Array.isArray(maybeSplits)) {
            splits = maybeSplits as Split[];
          }
        }
        // Caso 2: valor string que contiene JSON
        else if (typeof splitsRaw === 'string') {
          const parsed = JSON.parse(splitsRaw);

          if (Array.isArray(parsed)) {
            splits = parsed as Split[];
          } else if (parsed && Array.isArray((parsed as any).splits)) {
            splits = (parsed as any).splits as Split[];
          }
        }
      } catch (e) {
        console.warn('⚠️ No se pudieron parsear los splits desde Redis (lol_season_splits):', e);
      }
    }

    if (startDate && endDate && seasonName) {
      console.log('✅ Datos obtenidos de Redis');
      return { startDate, endDate, seasonName, splits };
    }

    // Si no hay datos en Redis, obtener de Perplexity
    console.log('⚠️ No hay datos en Redis, obteniendo de Perplexity...');
    const aiData = await fetchSeasonDataFromAI();

    // Guardar en Redis
    await redis.set('lol_season_start', aiData.startDate);
    await redis.set('lol_season_end', aiData.endDate);
    await redis.set('lol_season_name', aiData.seasonName);
    // Nota: los splits se gestionan aparte en la clave lol_season_splits

    console.log('✅ Datos guardados en Redis');
    return aiData;
  } catch (error) {
    console.error('❌ Error obteniendo datos:', error);
    // Fallback a Perplexity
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
