import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const maxDuration = 10;

export async function GET(request: Request) {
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
    } catch (apiError) {
      console.error('❌ Twitter API error:', apiError);
      
      let errorMessage = 'Unknown error';
      let errorDetails = {};

      if (apiError instanceof Error) {
        errorMessage = apiError.message;
      }

      if (typeof apiError === 'object' && apiError !== null) {
        const twitterError = apiError as any;
        if (twitterError.code) {
          errorDetails = { code: twitterError.code };
        }
        if (twitterError.data) {
          errorDetails = { ...errorDetails, data: twitterError.data };
        }
      }

      return NextResponse.json({
        success: false,
        message: 'Twitter credentials are invalid or expired',
        credentials: credentialsStatus,
        error: errorMessage,
        errorDetails,
        help: 'Check your credentials in Vercel environment variables. You may need to regenerate them in Twitter Developer Portal.',
      }, { status: 401 });
    }
  } catch (error) {
    console.error('Error testing Twitter credentials:', error);
    return NextResponse.json(
      { 
        error: 'Failed to test credentials', 
        details: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    );
  }
}
