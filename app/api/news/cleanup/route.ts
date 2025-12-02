import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export const runtime = 'nodejs';
export const maxDuration = 10;

export async function DELETE(request: Request) {
  try {
    // Verificar autorización
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;
    
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    console.log('🗑️ Starting cleanup of old news...');

    // Eliminar noticias antiguas (más de 30 días)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const { data, error } = await supabase
      .from('news')
      .delete()
      .lt('date', thirtyDaysAgo.toISOString())
      .select('id');

    if (error) {
      console.error('❌ Cleanup error:', error);
      throw error;
    }

    const deletedCount = data?.length || 0;
    console.log(`✅ Deleted ${deletedCount} old articles`);

    return NextResponse.json({
      success: true,
      deleted: deletedCount,
      cutoff_date: thirtyDaysAgo.toISOString(),
    });
  } catch (error) {
    console.error('Error during cleanup:', error);
    return NextResponse.json(
      { error: 'Failed to cleanup old news', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
