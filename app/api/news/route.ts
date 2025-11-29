import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export const runtime = 'edge';
export const revalidate = 0; // No cachear
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { data, error } = await supabase
      .from('news')
      .select('*')
      .order('date', { ascending: false })
      .limit(20);

    if (error) {
      // Si la tabla no existe aún, retornar array vacío sin error
      if (error.code === '42P01' || error.message.includes('does not exist')) {
        return NextResponse.json({
          news: [],
          lastUpdate: new Date().toISOString(),
        });
      }
      throw error;
    }

    return NextResponse.json({
      news: data || [],
      lastUpdate: data?.[0]?.date || new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error fetching news:', error);
    return NextResponse.json(
      { news: [], lastUpdate: new Date().toISOString() },
      { status: 200 }
    );
  }
}
