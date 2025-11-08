import { NextResponse } from 'next/server';
import { getRedisClient } from '../lib/redis';

export const runtime = 'edge';

// Variables temporales en memoria para desarrollo
let devSeasonStartDate: string | null = null;
let devSeasonEndDate: string | null = null;
let devSeasonName: string | null = null;

async function fetchSeasonDataFromAI() {
  try {
    const perplexityApiKey = process.env.PERPLEXITY_API_KEY;
    
    if (!perplexityApiKey) {
      console.error('PERPLEXITY_API_KEY not configured');
      return null;
    }

    console.log('🤖 Fetching season data from Perplexity AI...');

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
      console.error('Perplexity API error:', await response.text());
      return null;
    }

    const data = await response.json();
    const aiResponse = data.choices?.[0]?.message?.content?.trim();

    if (!aiResponse) {
      console.error('No response from Perplexity');
      return null;
    }

    console.log('AI Response:', aiResponse);

    // Intentar parsear como JSON
    let seasonData;
    try {
      const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
      const jsonString = jsonMatch ? jsonMatch[0] : aiResponse;
      seasonData = JSON.parse(jsonString);
    } catch (parseError) {
      console.error('Failed to parse JSON:', parseError);
      
      // Fallback: extraer fechas con regex
      const dates = aiResponse.match(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z/g);
      if (!dates || dates.length < 2) {
        return null;
      }
      
      seasonData = {
        startDate: dates[0],
        endDate: dates[1],
        seasonName: 'Season 2025 - Split 3'
      };
    }

    // Validar fechas
    const startDate = new Date(seasonData.startDate);
    const endDate = new Date(seasonData.endDate);
    
    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      console.error('Invalid dates from AI');
      return null;
    }

    if (startDate >= endDate) {
      console.error('Start date must be before end date');
      return null;
    }

    console.log('✅ Successfully fetched season data from AI');
    
    return {
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      seasonName: seasonData.seasonName || 'Season 2025'
    };
  } catch (error) {
    console.error('Error fetching from Perplexity:', error);
    return null;
  }
}

export async function GET() {
  try {
    // En desarrollo sin KV, usamos variables en memoria
    const isDev = process.env.NODE_ENV === 'development' && !process.env.KV_REST_API_URL;
    
    if (isDev) {
      // Si no hay datos en memoria, obtenerlos de Perplexity
      if (!devSeasonStartDate || !devSeasonEndDate) {
        console.log('No season data in memory, fetching from AI...');
        
        const aiData = await fetchSeasonDataFromAI();
        
        if (aiData) {
          devSeasonStartDate = aiData.startDate;
          devSeasonEndDate = aiData.endDate;
          devSeasonName = aiData.seasonName;
          
          return NextResponse.json({
            startDate: devSeasonStartDate,
            endDate: devSeasonEndDate,
            seasonName: devSeasonName,
            isDefault: false,
            devMode: true,
            source: 'Perplexity AI'
          });
        } else {
          return NextResponse.json(
            { error: 'Failed to fetch season data from AI. Please configure PERPLEXITY_API_KEY.' },
            { status: 500 }
          );
        }
      }
      
      return NextResponse.json({
        startDate: devSeasonStartDate,
        endDate: devSeasonEndDate,
        seasonName: devSeasonName,
        isDefault: false,
        devMode: true,
        cached: true
      });
    }
    
    // En producción, usar Redis (Vercel KV o Upstash)
    const redis = await getRedisClient();
    let seasonStartDate = await redis.get<string>('lol_season_start_date');
    let seasonEndDate = await redis.get<string>('lol_season_end_date');
    let seasonName = await redis.get<string>('lol_season_name');
    
    // Si no hay datos en Redis, obtenerlos de Perplexity
    if (!seasonStartDate || !seasonEndDate) {
      console.log('No season data in Redis, fetching from AI...');
      
      const aiData = await fetchSeasonDataFromAI();
      
      if (aiData) {
        await redis.set('lol_season_start_date', aiData.startDate);
        await redis.set('lol_season_end_date', aiData.endDate);
        await redis.set('lol_season_name', aiData.seasonName);
        
        seasonStartDate = aiData.startDate;
        seasonEndDate = aiData.endDate;
        seasonName = aiData.seasonName;
        
        return NextResponse.json({
          startDate: seasonStartDate,
          endDate: seasonEndDate,
          seasonName: seasonName,
          isDefault: false,
          source: 'Perplexity AI'
        });
      } else {
        return NextResponse.json(
          { error: 'Failed to fetch season data from AI. Please configure PERPLEXITY_API_KEY.' },
          { status: 500 }
        );
      }
    }
    
    return NextResponse.json({
      startDate: seasonStartDate,
      endDate: seasonEndDate,
      seasonName: seasonName,
      isDefault: false,
      cached: true
    });
  } catch (error) {
    console.error('Error fetching season data:', error);
    return NextResponse.json(
      { error: 'Failed to fetch season data' },
      { status: 500 }
    );
  }
}
