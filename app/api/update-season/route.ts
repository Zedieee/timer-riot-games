import { NextRequest, NextResponse } from 'next/server';
import { getRedisClient } from '../lib/redis';

export const runtime = 'edge';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { startDate, endDate, seasonName, apiKey } = body;
    
    // Proteger la ruta con una API key
    if (apiKey !== process.env.UPDATE_API_KEY) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    if (!endDate) {
      return NextResponse.json(
        { error: 'endDate is required' },
        { status: 400 }
      );
    }
    
    // Validar que las fechas sean válidas
    const end = new Date(endDate);
    if (isNaN(end.getTime())) {
      return NextResponse.json(
        { error: 'Invalid endDate format' },
        { status: 400 }
      );
    }

    let start: Date | null = null;
    if (startDate) {
      start = new Date(startDate);
      if (isNaN(start.getTime())) {
        return NextResponse.json(
          { error: 'Invalid startDate format' },
          { status: 400 }
        );
      }
      
      // Verificar que el inicio sea antes del fin
      if (start >= end) {
        return NextResponse.json(
          { error: 'startDate must be before endDate' },
          { status: 400 }
        );
      }
    }
    
    // En desarrollo sin Redis, usar variable en memoria
    const isDev = process.env.NODE_ENV === 'development' && 
                  !process.env.KV_REST_API_URL && 
                  !process.env.UPSTASH_REDIS_REST_URL;
    
    if (isDev) {
      // En modo desarrollo, solo validamos pero no guardamos
      return NextResponse.json({
        success: true,
        startDate: start?.toISOString(),
        endDate: end.toISOString(),
        seasonName: seasonName || 'Season 2025',
        message: 'Season data updated successfully (dev mode - not persisted)',
        devMode: true
      });
    }
    
    // En producción, actualizar en Redis
    const redis = await getRedisClient();
    
    if (start) {
      await redis.set('lol_season_start_date', start.toISOString());
    }
    await redis.set('lol_season_end_date', end.toISOString());
    if (seasonName) {
      await redis.set('lol_season_name', seasonName);
    }
    
    return NextResponse.json({
      success: true,
      startDate: start?.toISOString(),
      endDate: end.toISOString(),
      seasonName: seasonName || 'Season 2025',
      message: 'Season data updated successfully'
    });
  } catch (error) {
    console.error('Error updating season data:', error);
    return NextResponse.json(
      { error: 'Failed to update season data' },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    message: 'Use POST to update the season data',
    example: {
      startDate: '2025-09-03T00:00:00Z',
      endDate: '2025-12-09T23:59:59Z',
      seasonName: 'Season 2025 - Split 3',
      apiKey: 'your-secret-key'
    }
  });
}
