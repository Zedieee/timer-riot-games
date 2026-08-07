import { NextRequest, NextResponse } from 'next/server';
import { getRedisClient } from '../../lib/redis';
import { isCronAuthorized } from '@/lib/cron-auth';

export const runtime = 'edge';

async function fetchNewSeasonDataFromAI() {
  const PERPLEXITY_API_KEY = process.env.PERPLEXITY_API_KEY;

  if (!PERPLEXITY_API_KEY) {
    console.warn('⚠️ PERPLEXITY_API_KEY no configurada');
    return null;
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
            content: `Search for the NEXT/UPCOMING League of Legends ranked season dates:

IMPORTANT: I need the dates for the ENTIRE season, not individual splits.
- Find when the next season starts
- Find when the next season ends (usually 10-11 months after start)

Search these sources:
1. Official League of Legends website (leagueoflegends.com)
2. Riot Games official announcements about next season
3. Recent news articles about upcoming season

Respond ONLY with this exact JSON format (no explanations):
{
  "startDate": "YYYY-MM-DDTHH:MM:SSZ",
  "endDate": "YYYY-MM-DDTHH:MM:SSZ",
  "seasonName": "Season YYYY"
}

If you find Split dates, ignore them. Only provide FULL season dates.`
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
          return parsed;
        }
      }
    } catch {
      console.warn('⚠️ Error parseando JSON de Perplexity');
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

    return null;
  } catch (error) {
    console.error('❌ Error obteniendo datos de Perplexity:', error);
    return null;
  }
}

export async function GET(request: NextRequest) {
  if (!isCronAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    // Obtener cliente Redis
    const redis = await getRedisClient();
    
    // Obtener la fecha actual de finalización
    const currentEndDate = await redis.get<string>('lol_season_end');
    
    if (!currentEndDate) {
      return NextResponse.json({
        message: 'No end date set',
        action: 'skipped'
      });
    }

    const now = new Date();
    const endDate = new Date(currentEndDate);

    // Si la temporada ya terminó, consultar Perplexity para la nueva fecha
    if (now >= endDate) {
      console.log('🔄 Temporada terminada, obteniendo nueva...');
      
      const newSeasonData = await fetchNewSeasonDataFromAI();
      
      if (newSeasonData) {
        // Actualizar Redis con los nuevos datos (live keys)
        const { writeLolSeasonToRedis } = await import('@/lib/riot/season-redis');
        await writeLolSeasonToRedis(redis, {
          startDate: newSeasonData.startDate,
          endDate: newSeasonData.endDate,
          seasonName: newSeasonData.seasonName,
          // Keep existing lock state preference: unlocking lets patch sync resume later.
          manualLock: false,
        });
        
        return NextResponse.json({
          message: 'Season data updated from Perplexity AI',
          oldDate: currentEndDate,
          newStartDate: newSeasonData.startDate,
          newEndDate: newSeasonData.endDate,
          newSeasonName: newSeasonData.seasonName,
          source: 'Perplexity AI',
          action: 'updated'
        });
      }
      
      // Fallback: añadir 3 meses si falla Perplexity
      console.warn('⚠️ Perplexity falló, usando fallback +3 meses');
      const newStartDate = new Date(now);
      const newEndDate = new Date(now);
      newEndDate.setMonth(newEndDate.getMonth() + 3);
      
      const { writeLolSeasonToRedis } = await import('@/lib/riot/season-redis');
      await writeLolSeasonToRedis(redis, {
        startDate: newStartDate.toISOString(),
        endDate: newEndDate.toISOString(),
        seasonName: 'Season ' + now.getFullYear(),
        manualLock: false,
      });
      
      return NextResponse.json({
        message: 'Season dates updated (fallback)',
        oldDate: currentEndDate,
        newStartDate: newStartDate.toISOString(),
        newEndDate: newEndDate.toISOString(),
        action: 'updated',
        note: 'Perplexity unavailable, added 3 months as fallback'
      });
    }

    return NextResponse.json({
      message: 'Season still active',
      endDate: currentEndDate,
      daysLeft: Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)),
      action: 'no_update_needed'
    });

  } catch (error) {
    console.error('Error in cron job:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
