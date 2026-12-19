import { NextRequest, NextResponse } from 'next/server';
import { getRedisClient } from '../lib/redis';
import { limitPublicRequest } from '@/lib/public-rate-limit';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const slug = searchParams.get('slug') || 'home';

  if (!/^[a-z0-9][a-z0-9_-]{0,149}$/i.test(slug)) {
    return NextResponse.json({ error: 'Invalid slug' }, { status: 400 });
  }
  const limited = await limitPublicRequest(req, 'pageViews');
  if (limited) return limited;

  try {
    const redis = await getRedisClient();
    const key = `page_views:${slug}`;

    // Compatible tanto con Vercel KV como con Upstash Redis
    const views = await redis.incr(key);

    return NextResponse.json({ views });
  } catch (error) {
    console.error('Error updating page views:', error);
    return NextResponse.json({ views: null, error: 'Unable to update page views' }, { status: 500 });
  }
}
