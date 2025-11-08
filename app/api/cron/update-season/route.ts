/**
 * Vercel Cron Job para actualizar automáticamente la fecha de temporada
 * 
 * Para habilitar:
 * 1. Añadir este archivo en tu vercel.json:
 * 
 * {
 *   "crons": [{
 *     "path": "/api/cron/update-season",
 *     "schedule": "0 0 * * *"
 *   }]
 * }
 * 
 * 2. El cron se ejecutará diariamente a medianoche UTC
 */

import { kv } from '@vercel/kv';
import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'edge';

export async function GET(request: NextRequest) {
  // Verificar que la petición viene de Vercel Cron
  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }

  try {
    // Obtener la fecha actual de finalización
    const currentEndDate = await kv.get<string>('lol_season_end_date');
    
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
      // Verificar si Perplexity está configurado (preferido) o DeepSeek como fallback
      const apiKey = process.env.PERPLEXITY_API_KEY || process.env.DEEPSEEK_API_KEY;
      
      if (apiKey) {
        try {
          // Consultar a Perplexity/DeepSeek para obtener la nueva fecha
          const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://your-domain.vercel.app';
          const aiResponse = await fetch(`${baseUrl}/api/ai-update-season`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              apiKey: process.env.PERPLEXITY_API_KEY
            })
          });

          if (aiResponse.ok) {
            const data = await aiResponse.json();
            return NextResponse.json({
              message: 'Season data updated from AI',
              oldDate: currentEndDate,
              newStartDate: data.startDate,
              newEndDate: data.endDate,
              newSeasonName: data.seasonName,
              source: data.source,
              action: 'updated'
            });
          } else {
            // Si falla, usar fecha por defecto (+3 meses)
            const newStartDate = new Date(now);
            const newEndDate = new Date(now);
            newEndDate.setMonth(newEndDate.getMonth() + 3);
            
            await kv.set('lol_season_start_date', newStartDate.toISOString());
            await kv.set('lol_season_end_date', newEndDate.toISOString());
            
            return NextResponse.json({
              message: 'Season dates updated (AI failed, using default)',
              oldDate: currentEndDate,
              newStartDate: newStartDate.toISOString(),
              newEndDate: newEndDate.toISOString(),
              action: 'updated',
              note: 'AI unavailable, added 3 months as fallback'
            });
          }
        } catch (error) {
          console.error('Error querying AI:', error);
          // Fallback: añadir 3 meses
          const newStartDate = new Date(now);
          const newEndDate = new Date(now);
          newEndDate.setMonth(newEndDate.getMonth() + 3);
          
          await kv.set('lol_season_start_date', newStartDate.toISOString());
          await kv.set('lol_season_end_date', newEndDate.toISOString());
          
          return NextResponse.json({
            message: 'Season dates updated (error with AI)',
            oldDate: currentEndDate,
            newStartDate: newStartDate.toISOString(),
            newEndDate: newEndDate.toISOString(),
            action: 'updated',
            error: 'AI query failed, using fallback'
          });
        }
      } else {
        // Si no hay API configurada, añadir 3 meses
        const newStartDate = new Date(now);
        const newEndDate = new Date(now);
        newEndDate.setMonth(newEndDate.getMonth() + 3);
        
        await kv.set('lol_season_start_date', newStartDate.toISOString());
        await kv.set('lol_season_end_date', newEndDate.toISOString());
        
        return NextResponse.json({
          message: 'Season dates updated (no AI configured)',
          oldDate: currentEndDate,
          newStartDate: newStartDate.toISOString(),
          newEndDate: newEndDate.toISOString(),
          action: 'updated',
          note: 'Configure PERPLEXITY_API_KEY or DEEPSEEK_API_KEY for automatic updates'
        });
      }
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
