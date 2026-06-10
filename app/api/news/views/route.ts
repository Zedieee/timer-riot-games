import { NextResponse } from 'next/server';
import { getSupabaseAdmin, isSupabaseAdminConfigured } from '@/lib/supabase-admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const { slug } = await request.json();

    if (!slug || typeof slug !== 'string') {
      return NextResponse.json({ error: 'Missing slug' }, { status: 400 });
    }

    if (!isSupabaseAdminConfigured()) {
      return NextResponse.json({ views: 0, configured: false });
    }

    const supabase = getSupabaseAdmin();
    const { data: existing } = await supabase
      .from('article_views')
      .select('views')
      .eq('slug', slug)
      .maybeSingle();

    const nextViews = (existing?.views || 0) + 1;

    const { error } = await supabase.from('article_views').upsert({
      slug,
      views: nextViews,
      updated_at: new Date().toISOString(),
    });

    if (error) throw error;

    return NextResponse.json({ views: nextViews });
  } catch (error) {
    console.error('Error incrementing article views:', error);
    return NextResponse.json({ views: 0 }, { status: 200 });
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get('slug');

  if (!slug) {
    return NextResponse.json({ error: 'Missing slug' }, { status: 400 });
  }

  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json({ views: 0, configured: false });
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data } = await supabase.from('article_views').select('views').eq('slug', slug).maybeSingle();
    return NextResponse.json({ views: data?.views || 0 });
  } catch {
    return NextResponse.json({ views: 0 });
  }
}
