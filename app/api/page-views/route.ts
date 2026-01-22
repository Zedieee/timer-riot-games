import { NextRequest, NextResponse } from 'next/server';
import { getRedisClient } from '../lib/redis';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const slug = searchParams.get('slug') || 'home';

  try {
    const redis = await getRedisClient();
    const key = `page_views:${slug}`;

    // Compatible tanto con Vercel KV como con Upstash Redis
    const views = await (redis as any).incr(key);

    return NextResponse.json({ views });
  } catch (error) {
    console.error('Error updating page views:', error);
    return NextResponse.json({ views: null, error: 'Unable to update page views' }, { status: 500 });
  }
}
