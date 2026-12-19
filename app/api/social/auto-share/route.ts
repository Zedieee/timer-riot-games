import { NextResponse } from 'next/server';
import { isCronAuthorized } from '@/lib/cron-auth';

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
  const baseUrl = 'https://endofseasontracker.com';
  const url = `${baseUrl}/news/${article.slug}`;
  
  // Emojis por categoría
  const categoryEmojis: Record<string, string> = {
    riot: '🎮',
    esports: '🏆',
    streamers: '📺',
    patches: '⚡',
  };
  
  // Hashtags por categoría
  const categoryHashtags: Record<string, string[]> = {
    riot: ['#LeagueOfLegends', '#RiotGames'],
    esports: ['#LoLEsports', '#Esports'],
    streamers: ['#LeagueOfLegends', '#Gaming'],
    patches: ['#PatchNotes', '#LoL'],
  };
  
  const emoji = categoryEmojis[article.category] || '📰';
  const hashtags = categoryHashtags[article.category] || ['#LeagueOfLegends'];
  
  // Calcular espacio disponible: 280 (max) - URL (23 chars en Twitter) - hashtags - emojis - saltos de línea
  const urlLength = 23; // Twitter acorta todas las URLs a 23 caracteres
  const hashtagsText = hashtags.join(' ');
  const overhead = urlLength + hashtagsText.length + 10; // +10 para saltos de línea y espacios
  
  const availableForContent = 280 - overhead;
  
  // Preparar título
  let title = article.title;
  if (title.length > 100) {
    title = title.substring(0, 100) + '...';
  }
  
  // Preparar preview del contenido (summary)
  let preview = '';
  if (article.summary) {
    const maxPreviewLength = availableForContent - title.length - 5; // -5 para "\n\n"
    preview = article.summary.length > maxPreviewLength
      ? article.summary.substring(0, maxPreviewLength) + '...'
      : article.summary;
  }
  
  // Construir tweet con formato atractivo
  let tweet = `${emoji} ${title}`;
  
  if (preview) {
    tweet += `\n\n${preview}`;
  }
  
  tweet += `\n\n${hashtagsText}\n${url}`;
  
  // Verificar que no exceda 280 caracteres
  if (tweet.length > 280) {
    // Recortar el preview si es necesario
    const excessLength = tweet.length - 280;
    if (preview) {
      preview = preview.substring(0, preview.length - excessLength - 3) + '...';
      tweet = `${emoji} ${title}\n\n${preview}\n\n${hashtagsText}\n${url}`;
    }
  }
  
  return tweet;
}

// Función para postear en Twitter usando API v2
async function postToTwitter(tweet: string): Promise<boolean> {
  const apiKey = process.env.TWITTER_API_KEY;
  const apiSecret = process.env.TWITTER_API_SECRET;
  const accessToken = process.env.TWITTER_ACCESS_TOKEN;
  const accessSecret = process.env.TWITTER_ACCESS_TOKEN_SECRET;
  
  if (!apiKey || !apiSecret || !accessToken || !accessSecret) {
    console.log('⚠️ Twitter credentials not configured, skipping auto-share');
    console.log(`   API Key: ${apiKey ? 'SET' : 'MISSING'}`);
    console.log(`   API Secret: ${apiSecret ? 'SET' : 'MISSING'}`);
    console.log(`   Access Token: ${accessToken ? 'SET' : 'MISSING'}`);
    console.log(`   Access Secret: ${accessSecret ? 'SET' : 'MISSING'}`);
    return false;
  }

  try {
    console.log('🐦 Posting to Twitter/X...');
    console.log(`📝 Tweet preview: ${tweet.substring(0, 100)}...`);
    console.log(`📊 Length: ${tweet.length} characters`);
    
    // Importar dinámicamente para evitar problemas en edge runtime
    const { TwitterApi } = await import('twitter-api-v2');
    
    // Crear cliente con OAuth 1.0a
    const client = new TwitterApi({
      appKey: apiKey,
      appSecret: apiSecret,
      accessToken: accessToken,
      accessSecret: accessSecret,
    });
    
    // Postear tweet
    const result = await client.v2.tweet(tweet);
    
    console.log(`✅ Tweet posted successfully! ID: ${result.data.id}`);
    console.log(`🔗 URL: https://twitter.com/user/status/${result.data.id}`);
    
    return true;
  } catch {
    console.error('Failed to post the article to Twitter/X');
    return false;
  }
}

export async function POST(request: Request) {
  if (!isCronAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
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
  } catch {
    console.error('Auto-share failed');
    return NextResponse.json(
      { error: 'Failed to share article' },
      { status: 500 }
    );
  }
}
