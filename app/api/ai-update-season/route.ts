import { NextRequest, NextResponse } from 'next/server';
import { getRedisClient } from '../lib/redis';

export const runtime = 'edge';

/**
 * Endpoint para consultar a Perplexity AI y obtener la fecha de finalización
 * de la temporada de League of Legends con búsqueda web en tiempo real
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { apiKey } = body;
    
    // Proteger el endpoint
    if (apiKey !== process.env.PERPLEXITY_API_KEY) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const perplexityApiKey = process.env.PERPLEXITY_API_KEY;
    
    if (!perplexityApiKey) {
      return NextResponse.json(
        { error: 'PERPLEXITY_API_KEY not configured. Get one at https://www.perplexity.ai/settings/api' },
        { status: 500 }
      );
    }

    // Consultar a Perplexity con búsqueda web en tiempo real
    const response = await fetch('https://api.perplexity.ai/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${perplexityApiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'sonar',
        messages: [
          {
            role: 'system',
            content: 'Eres un asistente que busca información actualizada en internet sobre League of Legends. Responde en formato JSON sin explicaciones.'
          },
          {
            role: 'user',
            content: `Busca en internet información sobre la temporada actual de League of Legends.

Hoy es ${new Date().toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' })}.

Necesito:
1. Fecha de INICIO de la temporada/split actual
2. Fecha de FINALIZACIÓN de la temporada/split actual
3. Nombre de la temporada (ej: "Season 2025 - Split 3")
4. las fecha de inicio y fin deberan ser del split actual de la temporada
Busca en:
- Sitio oficial de League of Legends
- Anuncios de Riot Games
- Noticias recientes de esports

Responde ÚNICAMENTE en este formato JSON:
{
  "startDate": "YYYY-MM-DDTHH:MM:SSZ",
  "endDate": "YYYY-MM-DDTHH:MM:SSZ",
  "seasonName": "Season 2025 - Split 3"
}

NO agregues explicaciones, SOLO el JSON.`
          }
        ],
        temperature: 0,
        max_tokens: 100
      })
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('Perplexity API error:', error);
      return NextResponse.json(
        { error: 'Failed to query Perplexity API', details: error },
        { status: response.status }
      );
    }

    const data = await response.json();
    const aiResponse = data.choices?.[0]?.message?.content?.trim();

    console.log('=== Perplexity Response Debug ===');
    console.log('Full response:', JSON.stringify(data, null, 2));
    console.log('AI Response:', aiResponse);
    console.log('==================================');

    if (!aiResponse) {
      return NextResponse.json(
        { error: 'No response from Perplexity' },
        { status: 500 }
      );
    }

    // Intentar parsear como JSON
    let seasonData;
    try {
      // Limpiar el texto para obtener solo el JSON
      const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
      const jsonString = jsonMatch ? jsonMatch[0] : aiResponse;
      seasonData = JSON.parse(jsonString);
      
      console.log('Parsed JSON:', seasonData);
    } catch (parseError) {
      console.error('Failed to parse JSON, trying regex fallback:', parseError);
      
      // Fallback: extraer fechas con regex
      const dates = aiResponse.match(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z/g);
      if (!dates || dates.length < 2) {
        return NextResponse.json(
          { 
            error: 'Could not extract dates from AI response', 
            aiResponse,
            debug: 'Expected JSON format or at least 2 ISO dates'
          },
          { status: 400 }
        );
      }
      
      seasonData = {
        startDate: dates[0],
        endDate: dates[1],
        seasonName: 'Season 2025 - Split 3'
      };
    }

    // Validar que tengamos las fechas necesarias
    if (!seasonData.startDate || !seasonData.endDate) {
      return NextResponse.json(
        { 
          error: 'Missing required dates', 
          aiResponse,
          extracted: seasonData
        },
        { status: 400 }
      );
    }

    // Validar que las fechas sean válidas
    const startDate = new Date(seasonData.startDate);
    const endDate = new Date(seasonData.endDate);
    
    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      return NextResponse.json(
        { 
          error: 'Invalid date format from AI', 
          aiResponse,
          extracted: seasonData
        },
        { status: 400 }
      );
    }

    console.log('Parsed dates:', {
      start: startDate.toISOString(),
      end: endDate.toISOString()
    });

    // Verificar que la fecha de fin sea en el futuro
    const now = new Date();
    if (endDate <= now) {
      console.warn('End date is in the past:', endDate.toISOString(), 'Current:', now.toISOString());
      return NextResponse.json(
        { 
          error: 'End date is in the past', 
          endDate: endDate.toISOString(),
          currentDate: now.toISOString(),
          aiResponse,
          suggestion: 'Perplexity returned an outdated date. Please check manually or try again.'
        },
        { status: 400 }
      );
    }

    // Verificar que el inicio sea antes del fin
    if (startDate >= endDate) {
      return NextResponse.json(
        { 
          error: 'Start date must be before end date', 
          startDate: startDate.toISOString(),
          endDate: endDate.toISOString()
        },
        { status: 400 }
      );
    }

    // Guardar en la base de datos (LIVE keys + manual lock so daily sync cannot wipe this)
    const isDev = process.env.NODE_ENV === 'development' && 
                  !process.env.KV_REST_API_URL && 
                  !process.env.UPSTASH_REDIS_REST_URL;
    
    if (!isDev) {
      const { writeLolSeasonToRedis } = await import('@/lib/riot/season-redis');
      const redis = await getRedisClient();
      await writeLolSeasonToRedis(redis, {
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        seasonName: seasonData.seasonName || 'Season 2025',
        // Keep sync unlocked so wiki Annual Cycle remains source of truth.
        manualLock: false,
      });
    }

    return NextResponse.json({
      success: true,
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      seasonName: seasonData.seasonName || 'Season 2025',
      source: 'Perplexity AI (with web search)',
      aiResponse,
      saved: !isDev,
      manualLock: false,
      message: isDev 
        ? 'Season data fetched from AI (dev mode - not persisted)' 
        : 'Season data fetched from AI and saved (sync still active)'
    });

  } catch (error) {
    console.error('Error querying Perplexity:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    message: 'Use POST to query Perplexity AI for season end date',
    example: {
      apiKey: 'your-secret-key'
    },
    note: 'Requires PERPLEXITY_API_KEY environment variable. Get one at https://www.perplexity.ai/settings/api'
  });
}
