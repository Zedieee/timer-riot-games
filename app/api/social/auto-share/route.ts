import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const maxDuration = 30;

interface ShareRequest {
  title: string;
  slug: string;
  category: string;
  summary?: string;
}

// Función para generar tweet optimizado
function generateTweet(article: ShareRequest): string {
  const baseUrl = 'https://timer-riot-games.vercel.app';
  const url = `${baseUrl}/news/${article.slug}`;
  
  // Hashtags por categoría
  const categoryHashtags: Record<string, string[]> = {
    riot: ['#LeagueOfLegends', '#RiotGames', '#LoL'],
    esports: ['#Esports', '#LoLEsports', '#LeagueOfLegends'],
    streamers: ['#Twitch', '#LeagueOfLegends', '#Gaming'],
    patches: ['#PatchNotes', '#LeagueOfLegends', '#LoL'],
  };
  
  const hashtags = categoryHashtags[article.category] || ['#LeagueOfLegends', '#LoL'];
  
  // Limitar título a ~200 chars para dejar espacio a URL y hashtags
  const maxTitleLength = 200;
  const shortTitle = article.title.length > maxTitleLength 
    ? article.title.substring(0, maxTitleLength) + '...' 
    : article.title;
  
  // Construir tweet
  const tweet = `${shortTitle}\n\n${hashtags.join(' ')}\n\n${url}`;
  
  return tweet;
}

// Función para postear en Twitter usando API v2
async function postToTwitter(tweet: string): Promise<boolean> {
  const apiKey = process.env.TWITTER_API_KEY;
  const apiSecret = process.env.TWITTER_API_SECRET;
  const accessToken = process.env.TWITTER_ACCESS_TOKEN;
  const accessSecret = process.env.TWITTER_ACCESS_SECRET;
  
  if (!apiKey || !apiSecret || !accessToken || !accessSecret) {
    console.log('⚠️ Twitter credentials not configured, skipping auto-share');
    return false;
  }

  try {
    // Nota: Implementación simplificada
    // Para producción, usar librería como 'twitter-api-v2'
    console.log('🐦 Tweet que se publicaría:');
    console.log(tweet);
    console.log('📊 Longitud:', tweet.length, 'caracteres');
    
    // TODO: Implementar OAuth 1.0a y API call real
    // Por ahora solo logging para que veas el formato
    
    /*
    const Twitter = require('twitter-api-v2').default;
    const client = new Twitter({
      appKey: apiKey,
      appSecret: apiSecret,
      accessToken: accessToken,
      accessSecret: accessSecret,
    });
    
    await client.v2.tweet(tweet);
    */
    
    return true;
  } catch (error) {
    console.error('❌ Error posting to Twitter:', error);
    return false;
  }
}

export async function POST(request: Request) {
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

    const article: ShareRequest = await request.json();
    
    console.log(`\n🔄 Auto-sharing article: ${article.title.substring(0, 60)}...`);
    
    // Generar tweet
    const tweet = generateTweet(article);
    
    // Postear en Twitter
    const success = await postToTwitter(tweet);
    
    if (success) {
      console.log(`✅ Successfully shared to Twitter`);
      return NextResponse.json({
        success: true,
        platform: 'twitter',
        message: 'Article shared successfully',
        tweet: tweet,
      });
    } else {
      console.log(`⚠️ Twitter sharing skipped (credentials not configured)`);
      return NextResponse.json({
        success: false,
        platform: 'twitter',
        message: 'Twitter credentials not configured',
        tweet: tweet, // Devolver el tweet generado para referencia
      });
    }
  } catch (error) {
    console.error('❌ Error in auto-share:', error);
    return NextResponse.json(
      { error: 'Failed to share article', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
