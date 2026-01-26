import { NextRequest, NextResponse } from 'next/server';
import { getRedisClient } from '../../lib/redis';

export const runtime = 'edge';

async function fetchNewTftSeasonDataFromAI() {
  const PERPLEXITY_API_KEY = process.env.PERPLEXITY_API_KEY;

  if (!PERPLEXITY_API_KEY) {
    console.warn('⚠️ PERPLEXITY_API_KEY no configurada');
    return null;
  }

  try {
    const today = new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    const response = await fetch('https://api.perplexity.ai/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${PERPLEXITY_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'sonar',
        messages: [
          {
            role: 'system',
            content:
              'You are a Teamfight Tactics expert. Always use OFFICIAL Riot sources to answer about TFT ranked set start and end dates, such as support-teamfighttactics.riotgames.com.',
          },
          {
            role: 'user',
            content: `Today is ${today}.

Search the OFFICIAL Riot Games sources for the CURRENT or NEXT Teamfight Tactics ranked set (whichever is active or upcoming right now).

Priority sources:
- TFT support articles in this category: https://support-teamfighttactics.riotgames.com/hc/en-us/categories/1500001988861
- The specific Lore & Legends article and any newer set articles
- Any official Riot posts announcing the current TFT set schedule

I need:
1. The START date (first day players can play ranked for this set)
2. The END date (when the ranked TFT set ends and progress locks)
3. The official name of the set (for example: "Teamfight Tactics - Lore & Legends Part I").

Respond ONLY with this exact JSON format (no explanations):
{
  "startDate": "YYYY-MM-DDTHH:MM:SSZ",
  "endDate": "YYYY-MM-DDTHH:MM:SSZ",
  "seasonName": "Teamfight Tactics - X"
}

Make sure the dates exactly match the official Riot dates (convert to UTC in ISO 8601 format).`,
          },
        ],
        temperature: 0.1,
        max_tokens: 300,
      }),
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
      console.warn('⚠️ Error parseando JSON de Perplexity para TFT');
    }

    // Fallback: extraer con regex simple
    const startMatch = content.match(/startDate["\s:]+([0-9T:\-Z]+)/i);
    const endMatch = content.match(/endDate["\s:]+([0-9T:\-Z]+)/i);
    const seasonMatch = content.match(/seasonName["\s:]+([^",\n]+)/i);

    if (startMatch && endMatch && seasonMatch) {
      return {
        startDate: startMatch[1],
        endDate: endMatch[1],
        seasonName: seasonMatch[1].trim(),
      };
    }

    return null;
  } catch (error) {
    console.error('❌ Error obteniendo datos TFT de Perplexity:', error);
    return null;
  }
}

export async function GET(request: NextRequest) {
  // Verificar que la petición viene del CRON (mismo patrón que LoL)
  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const redis = await getRedisClient();

    const currentEndDate = await redis.get<string>('tft_season_end');

    const now = new Date();

    // Si no hay fecha guardada aún, intentamos obtenerla directamente
    if (!currentEndDate) {
      console.log('ℹ️ No TFT end date set, fetching from Perplexity...');
      const newSeasonData = await fetchNewTftSeasonDataFromAI();

      if (newSeasonData) {
        await redis.set('tft_season_start', newSeasonData.startDate);
        await redis.set('tft_season_end', newSeasonData.endDate);
        await redis.set('tft_season_name', newSeasonData.seasonName);

        return NextResponse.json({
          message: 'TFT season data initialized from Perplexity AI',
          newStartDate: newSeasonData.startDate,
          newEndDate: newSeasonData.endDate,
          newSeasonName: newSeasonData.seasonName,
          source: 'Perplexity AI',
          action: 'initialized',
        });
      }

      return NextResponse.json({
        message: 'Could not initialize TFT season data from Perplexity',
        action: 'failed',
      });
    }

    const endDate = new Date(currentEndDate);

    // Si la temporada TFT ya terminó o termina hoy, buscamos la nueva
    if (now >= endDate) {
      console.log('🔄 TFT set ended, fetching next/current from Perplexity...');

      const newSeasonData = await fetchNewTftSeasonDataFromAI();

      if (newSeasonData) {
        await redis.set('tft_season_start', newSeasonData.startDate);
        await redis.set('tft_season_end', newSeasonData.endDate);
        await redis.set('tft_season_name', newSeasonData.seasonName);

        return NextResponse.json({
          message: 'TFT season data updated from Perplexity AI',
          oldEndDate: currentEndDate,
          newStartDate: newSeasonData.startDate,
          newEndDate: newSeasonData.endDate,
          newSeasonName: newSeasonData.seasonName,
          source: 'Perplexity AI',
          action: 'updated',
        });
      }

      // Fallback: extender 60 días si falla Perplexity
      console.warn('⚠️ Perplexity falló para TFT, usando fallback +60 días');
      const newStartDate = new Date(now);
      const newEndDate = new Date(now);
      newEndDate.setDate(newEndDate.getDate() + 60);

      await redis.set('tft_season_start', newStartDate.toISOString());
      await redis.set('tft_season_end', newEndDate.toISOString());
      await redis.set('tft_season_name', `Teamfight Tactics Set ${now.getFullYear()}`);

      return NextResponse.json({
        message: 'TFT season dates updated (fallback)',
        oldEndDate: currentEndDate,
        newStartDate: newStartDate.toISOString(),
        newEndDate: newEndDate.toISOString(),
        action: 'updated_fallback',
      });
    }

    // Si todavía no ha terminado, no hacemos nada
    return NextResponse.json({
      message: 'TFT set still active',
      endDate: currentEndDate,
      daysLeft: Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)),
      action: 'no_update_needed',
    });
  } catch (error) {
    console.error('Error in TFT cron job:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
