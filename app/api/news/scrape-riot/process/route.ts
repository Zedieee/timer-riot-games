import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { scrapeRiotArticle } from '@/lib/riot-news-scraper';
import { enhanceArticleWithAI } from '@/lib/scraper';
import { generateSlug } from '@/lib/utils';
import { uploadImageToCloudinary, generateImagePublicId, isCloudinaryConfigured } from '@/lib/cloudinary';

export const runtime = 'nodejs';
export const maxDuration = 60;

interface ProcessedArticle {
  title: string;
  summary: string;
  content: string;
  category: string;
  source: string;
  source_url: string;
  image_url?: string;
  scraped_content?: string;
}

async function insertRiotArticle(article: ProcessedArticle) {
  const timestamp = Date.now();
  const uniqueId = `riot-${timestamp}-${Math.random().toString(36).substr(2, 9)}`;
  
  const articleData = {
    id: uniqueId,
    title: article.title,
    summary: article.summary,
    content: article.content,
    category: article.category,
    source: article.source,
    source_url: article.source_url,
    slug: generateSlug(article.title, uniqueId),
    image_url: article.image_url || null,
    scraped_content: article.scraped_content || null,
    date: new Date().toISOString(),
  };

  console.log(`   → Inserting: ${articleData.slug}`);

  const { data, error } = await supabase
    .from('news')
    .insert([articleData])
    .select();

  if (error) {
    console.error('   ❌ Supabase error:', error);
    throw error;
  }

  console.log(`   ✓ Saved to database`);
  
  // Devolver datos con slug para auto-share
  return { data, slug: articleData.slug };
}

/**
 * Endpoint para procesar UN artículo individual
 * Recibe URL, title, image via POST body
 */
export async function POST(request: Request) {
  const startTime = Date.now();
  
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

    // Interruptor global para desactivar scraping de noticias
    if (process.env.NEWS_CRON_ENABLED !== 'true') {
      return NextResponse.json({
        success: false,
        status: 'disabled',
        message: 'Riot single-article processing disabled via NEWS_CRON_ENABLED env var (set to "true" to enable)',
      });
    }

    const body = await request.json();
    const { url, title, image, category: suggestedCategory } = body;

    if (!url || !title) {
      return NextResponse.json(
        { error: 'Missing required fields: url, title' },
        { status: 400 }
      );
    }

    console.log(`\n🔄 Processing article: ${title.substring(0, 60)}...`);
    console.log(`   URL: ${url}`);

    // 1. Scrapear contenido completo
    console.log(`   → Scraping full article...`);
    const fullArticle = await scrapeRiotArticle(url);
    
    if (!fullArticle || fullArticle.content.length < 200) {
      console.log(`   ⚠️ Insufficient content (${fullArticle?.content.length || 0} chars)`);
      return NextResponse.json({
        success: false,
        message: 'Insufficient content scraped',
        url,
      }, { status: 400 });
    }

    console.log(`   ✓ Scraped ${fullArticle.content.length} characters`);

    // 2. Determinar categoría (validar que sea una de las permitidas)
    const validCategories = ['riot', 'esports', 'streamers', 'patches'] as const;
    type ValidCategory = typeof validCategories[number];
    
    let category: ValidCategory = 'riot'; // Default
    
    // Si viene una categoría sugerida, validar que sea válida
    if (suggestedCategory && validCategories.includes(suggestedCategory as ValidCategory)) {
      category = suggestedCategory as ValidCategory;
    }
    
    // Detectar categoría automáticamente basado en contenido
    const lower = (title + fullArticle.content).toLowerCase();
    
    if (lower.includes('patch') || lower.includes('update') || lower.includes('balance')) {
      category = 'patches';
    } else if (lower.includes('esports') || lower.includes('worlds') || lower.includes('lcs') || lower.includes('lec') || lower.includes('tournament')) {
      category = 'esports';
    } else if (lower.includes('streamer') || lower.includes('content creator') || lower.includes('twitch')) {
      category = 'streamers';
    }

    console.log(`   → Category: ${category}${suggestedCategory && suggestedCategory !== category ? ` (suggested was: ${suggestedCategory})` : ''}`);

    // 3. Mejorar con IA (con fallback)
    let enhanced;
    try {
      console.log(`   → Enhancing with AI (${fullArticle.content.length} chars, ${fullArticle.content.split(' ').length} words)...`);
      enhanced = await enhanceArticleWithAI(
        fullArticle.content,
        fullArticle.title,
        category
      );
      console.log(`   ✓ AI enhancement complete - Generated ${enhanced.content.length} chars`);
      console.log(`   ✓ Title: "${enhanced.title.substring(0, 60)}..."`);
    } catch (aiError) {
      console.error(`   ⚠️ AI failed, using scraped content:`, aiError instanceof Error ? aiError.message : 'Unknown');
      // Fallback: formatear el contenido scrapeado de forma básica
      const paragraphs = fullArticle.content.split('\n\n').filter(p => p.length > 50);
      enhanced = {
        title: fullArticle.title,
        summary: paragraphs[0]?.substring(0, 250) + '...' || fullArticle.content.substring(0, 250) + '...',
        content: paragraphs.join('\n\n') || fullArticle.content,
      };
    }

    // 4. Subir imagen a Cloudinary (si está configurado)
    let finalImageUrl = fullArticle.image || image;
    
    if (finalImageUrl && isCloudinaryConfigured()) {
      console.log(`   📸 Processing image...`);
      const tempSlug = generateSlug(enhanced.title, `temp-${Date.now()}`);
      const publicId = generateImagePublicId(tempSlug);
      
      const cloudinaryUrl = await uploadImageToCloudinary(
        finalImageUrl,
        'lol-news/riot',
        publicId
      );
      
      if (cloudinaryUrl) {
        finalImageUrl = cloudinaryUrl;
      }
    }

    // 5. Guardar en base de datos
    console.log(`   → Saving to database...`);
    const { slug } = await insertRiotArticle({
      title: enhanced.title,
      summary: enhanced.summary,
      content: enhanced.content,
      category,
      source: 'Riot Games',
      source_url: url,
      image_url: finalImageUrl,
      scraped_content: fullArticle.content.substring(0, 3000), // Guardar más contenido original
    });

    const duration = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log(`   ✅ SUCCESS in ${duration}s`);

    // Auto-share a Twitter (sin esperar, no bloquear respuesta)
    fetch('https://endofseasontracker.com/api/social/auto-share', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.CRON_SECRET}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: enhanced.title,
        slug: slug,
        category: category,
        summary: enhanced.summary,
      }),
    }).catch(error => {
      console.error('⚠️ Auto-share failed (non-blocking):', error);
    });

    return NextResponse.json({
      success: true,
      message: 'Article processed and saved',
      article: {
        title: enhanced.title,
        category,
        duration: `${duration}s`,
      },
    });
  } catch (error) {
    const duration = ((Date.now() - startTime) / 1000).toFixed(1);
    console.error(`   ❌ Error after ${duration}s:`, error);
    
    return NextResponse.json(
      { 
        error: 'Failed to process article', 
        details: error instanceof Error ? error.message : 'Unknown error',
        duration: `${duration}s`,
      },
      { status: 500 }
    );
  }
}

/**
 * Endpoint GET para info
 */
export async function GET() {
  return NextResponse.json({
    endpoint: '/api/news/scrape-riot/process',
    description: 'Processes a single Riot article',
    method: 'POST',
    body: {
      url: 'Article URL (required)',
      title: 'Article title (required)',
      image: 'Article image URL (optional)',
      category: 'Suggested category (optional)',
    },
    process: 'Scrapes article → Enhances with AI → Saves to Supabase',
    note: 'Designed to be called from GitHub Actions workflow',
  });
}
