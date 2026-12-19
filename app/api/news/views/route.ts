import { NextResponse } from 'next/server';
import { getSupabaseAdmin, isSupabaseAdminConfigured } from '@/lib/supabase-admin';
import { limitPublicRequest } from '@/lib/public-rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function isArticleSlug(value: unknown): value is string {
  return typeof value === 'string' && /^[\p{L}\p{N}][\p{L}\p{N}\p{M}._-]{0,199}$/u.test(value);
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const slug = body?.slug;

    if (!isArticleSlug(slug)) {
      return NextResponse.json({ error: 'Missing or invalid slug' }, { status: 400 });
    }

    const limited = await limitPublicRequest(request, 'articleViews');
    if (limited) return limited;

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

  if (!isArticleSlug(slug)) {
    return NextResponse.json({ error: 'Missing or invalid slug' }, { status: 400 });
  }

  const limited = await limitPublicRequest(request, 'articleViews');
  if (limited) return limited;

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
