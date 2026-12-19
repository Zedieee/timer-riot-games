import { NextResponse } from 'next/server';
import { isCronAuthorized } from '@/lib/cron-auth';

export const runtime = 'nodejs';
export const maxDuration = 10;

export async function GET(request: Request) {
  if (!isCronAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const apiKey = process.env.TWITTER_API_KEY;
    const apiSecret = process.env.TWITTER_API_SECRET;
    const accessToken = process.env.TWITTER_ACCESS_TOKEN;
    const accessSecret = process.env.TWITTER_ACCESS_TOKEN_SECRET;

    console.log('🔍 Testing Twitter credentials...');

    // Verificar que existan las credenciales
    const credentialsStatus = {
      apiKey: apiKey ? '✅ SET' : '❌ MISSING',
      apiSecret: apiSecret ? '✅ SET' : '❌ MISSING',
      accessToken: accessToken ? '✅ SET' : '❌ MISSING',
      accessSecret: accessSecret ? '✅ SET' : '❌ MISSING',
    };

    console.log('Credentials status:', credentialsStatus);

    if (!apiKey || !apiSecret || !accessToken || !accessSecret) {
      return NextResponse.json({
        success: false,
        message: 'Twitter credentials not configured',
        credentials: credentialsStatus,
        help: 'Add these environment variables in Vercel: TWITTER_API_KEY, TWITTER_API_SECRET, TWITTER_ACCESS_TOKEN, TWITTER_ACCESS_SECRET',
      }, { status: 400 });
    }

    // Intentar verificar credenciales con Twitter API
    try {
      const { TwitterApi } = await import('twitter-api-v2');
      
      const client = new TwitterApi({
        appKey: apiKey,
        appSecret: apiSecret,
        accessToken: accessToken,
        accessSecret: accessSecret,
      });

      // Verificar credenciales obteniendo info del usuario autenticado
      const me = await client.v2.me();
      
      console.log('✅ Twitter API authenticated successfully');
      console.log(`   User: @${me.data.username}`);
      console.log(`   Name: ${me.data.name}`);

      return NextResponse.json({
        success: true,
        message: 'Twitter credentials are valid',
        credentials: credentialsStatus,
        account: {
          username: me.data.username,
          name: me.data.name,
          id: me.data.id,
        },
        ready: true,
      });
    } catch {
      console.error('Twitter/X credential verification failed');
      return NextResponse.json({
        success: false,
        message: 'Twitter credentials are invalid or expired',
        credentials: credentialsStatus,
        help: 'Check your credentials in Vercel environment variables. You may need to regenerate them in Twitter Developer Portal.',
      }, { status: 401 });
    }
  } catch {
    console.error('Error testing Twitter credentials');
    return NextResponse.json(
      { 
      error: 'Failed to test credentials',
      },
      { status: 500 }
    );
  }
}
