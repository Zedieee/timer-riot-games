import { getRedisClient } from './redis';

// Variables en memoria para desarrollo
let devSeasonStartDate = '2025-01-09T00:00:00Z';
let devSeasonEndDate = '2025-12-09T00:00:00Z';
let devSeasonName = 'Season 2025';

export interface SeasonData {
  startDate: string;
  endDate: string;
  seasonName: string;
}

async function fetchSeasonDataFromAI(): Promise<SeasonData> {
  const PERPLEXITY_API_KEY = process.env.PERPLEXITY_API_KEY;

  if (!PERPLEXITY_API_KEY) {
    console.warn('⚠️ PERPLEXITY_API_KEY no configurada, usando datos por defecto');
    return {
      startDate: devSeasonStartDate,
      endDate: devSeasonEndDate,
      seasonName: devSeasonName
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
            role: 'user',
            content: `What is the current League of Legends ranked season? When did it start and when does it end? Respond ONLY with this exact JSON format and nothing else:
{
  "startDate": "YYYY-MM-DDTHH:MM:SSZ",
  "endDate": "YYYY-MM-DDTHH:MM:SSZ",
  "seasonName": "Season YYYY"
}`
          }
        ],
        temperature: 0.1,
        max_tokens: 200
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
      seasonName: devSeasonName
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
      seasonName: devSeasonName
    };
  }

  try {
    const redis = await getRedisClient();

    const startDate = await redis.get<string>('lol_season_start');
    const endDate = await redis.get<string>('lol_season_end');
    const seasonName = await redis.get<string>('lol_season_name');

    if (startDate && endDate && seasonName) {
      console.log('✅ Datos obtenidos de Redis');
      return { startDate, endDate, seasonName };
    }

    // Si no hay datos en Redis, obtener de Perplexity
    console.log('⚠️ No hay datos en Redis, obteniendo de Perplexity...');
    const aiData = await fetchSeasonDataFromAI();

    // Guardar en Redis
    await redis.set('lol_season_start', aiData.startDate);
    await redis.set('lol_season_end', aiData.endDate);
    await redis.set('lol_season_name', aiData.seasonName);

    console.log('✅ Datos guardados en Redis');
    return aiData;
  } catch (error) {
    console.error('❌ Error obteniendo datos:', error);
    // Fallback a Perplexity
    return fetchSeasonDataFromAI();
  }
}

// Función para actualizar datos en desarrollo
export function updateDevSeasonData(startDate: string, endDate: string, seasonName: string) {
  devSeasonStartDate = startDate;
  devSeasonEndDate = endDate;
  devSeasonName = seasonName;
}
