import { getRedisClient } from './redis';
import { getLoreLegendsDatesFromSupport } from '@/lib/tft-support-scraper';

export interface TftSeasonData {
  startDate: string;
  endDate: string;
  seasonName: string;
}

// Valores por defecto en desarrollo para el set actual de TFT (ajusta según cambien las fechas)
let devTftSeasonStartDate = '2025-01-08T00:00:00Z';
let devTftSeasonEndDate = '2025-03-31T23:59:59Z';
let devTftSeasonName = 'TFT Lore & Legends: Part I';

export async function getTftSeasonData(): Promise<TftSeasonData> {
  const isDev = !process.env.UPSTASH_REDIS_REST_URL && !process.env.KV_REST_API_URL;

  if (isDev) {
    console.log('🔧 Modo desarrollo TFT: usando datos en memoria');
    return {
      startDate: devTftSeasonStartDate,
      endDate: devTftSeasonEndDate,
      seasonName: devTftSeasonName,
    };
  }

  try {
    const redis = await getRedisClient();

    const startDate = await redis.get<string>('tft_season_start');
    const endDate = await redis.get<string>('tft_season_end');
    const seasonName = await redis.get<string>('tft_season_name');

    if (startDate && endDate && seasonName) {
      console.log('✅ Datos TFT obtenidos de Redis');
      return { startDate, endDate, seasonName };
    }

    console.log('⚠️ No hay datos TFT en Redis, intentando scrapear el soporte de TFT...');
    const scraped = await getLoreLegendsDatesFromSupport();

    if (scraped && scraped.startDate && scraped.endDate && scraped.seasonName) {
      await redis.set('tft_season_start', scraped.startDate);
      await redis.set('tft_season_end', scraped.endDate);
      await redis.set('tft_season_name', scraped.seasonName);

      console.log('✅ Datos TFT guardados en Redis desde soporte de TFT');
      return scraped;
    }

    console.warn('⚠️ No se pudieron obtener datos TFT desde soporte. Usando valores por defecto.');
    return {
      startDate: devTftSeasonStartDate,
      endDate: devTftSeasonEndDate,
      seasonName: devTftSeasonName,
    };
  } catch (error) {
    console.error('❌ Error obteniendo datos TFT:', error);
    return {
      startDate: devTftSeasonStartDate,
      endDate: devTftSeasonEndDate,
      seasonName: devTftSeasonName,
    };
  }
}

export function updateDevTftSeasonData(startDate: string, endDate: string, seasonName: string) {
  devTftSeasonStartDate = startDate;
  devTftSeasonEndDate = endDate;
  devTftSeasonName = seasonName;
}
