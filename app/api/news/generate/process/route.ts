import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { scrapeArticle, enhanceArticleWithAI } from '@/lib/scraper';
import { generateSlug } from '@/lib/utils';
import { uploadImageToCloudinary, generateImagePublicId, isCloudinaryConfigured } from '@/lib/cloudinary';

export const runtime = 'nodejs';
export const maxDuration = 60;

interface ProcessArticleRequest {
  title: string;
  summary: string;
  content: string;
  category: 'riot' | 'esports' | 'streamers' | 'patches';
  source: string;
  sourceUrl: string;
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

    // Interruptor global para desactivar procesamiento de noticias generadas
    if (process.env.NEWS_CRON_ENABLED !== 'true') {
      return NextResponse.json({
        success: false,
        status: 'disabled',
        message: 'Generated news processing disabled via NEWS_CRON_ENABLED env var (set to "true" to enable)',
      });
    }

    const article: ProcessArticleRequest = await request.json();
    
    console.log(`\n🔄 Processing article: ${article.title.substring(0, 60)}...`);
    console.log(`📍 Source: ${article.source}`);
    console.log(`🔗 URL: ${article.sourceUrl}`);

    let finalArticle = {
      title: article.title,
      summary: article.summary,
      content: article.content,
      image_url: null as string | null,
      scraped_content: null as string | null,
    };

    try {
      // Intentar scrapear el contenido real
      console.log(`🕷️ Scraping article...`);
      const scraped = await scrapeArticle(article.sourceUrl);
      
      if (scraped && scraped.content.length >= 100) {
        console.log(`✅ Scraped ${scraped.content.length} chars (${Math.round(scraped.content.length / 5)} words)`);
        
        // Mejorar con IA
        console.log(`🤖 Enhancing with DeepSeek AI...`);
        const enhanced = await enhanceArticleWithAI(
          scraped.content,
          article.title,
          article.category
        );

        if (enhanced) {
          console.log(`✅ AI enhanced: ${enhanced.content.length} chars (${Math.round(enhanced.content.length / 5)} words)`);
          console.log(`📝 New title: ${enhanced.title.substring(0, 60)}...`);
          
          finalArticle = {
            title: enhanced.title,
            summary: enhanced.summary,
            content: enhanced.content,
            image_url: scraped.image || null,
            scraped_content: scraped.content.substring(0, 3000),
          };
        } else {
          console.log(`⚠️ AI enhancement failed, formatting scraped content...`);
          // Fallback: usar contenido scrapeado formateado
          const paragraphs = scraped.content
            .split('\n')
            .filter(p => p.trim().length > 0)
            .map(p => `<p>${p.trim()}</p>`)
            .join('\n');
          
          finalArticle = {
            title: article.title,
            summary: article.summary,
            content: paragraphs || article.content,
            image_url: scraped.image || null,
            scraped_content: scraped.content.substring(0, 3000),
          };
        }
      } else {
        console.log(`⚠️ Insufficient scraped content (${scraped?.content.length || 0} chars), using Perplexity content`);
      }
    } catch (scrapeError) {
      console.error(`❌ Scraping/AI error:`, scrapeError);
      console.log(`⚠️ Using original Perplexity content as fallback`);
    }

    // Subir imagen a Cloudinary (si está configurado y hay imagen)
    let cloudinaryImageUrl = finalArticle.image_url;
    
    if (cloudinaryImageUrl && isCloudinaryConfigured()) {
      console.log(`📸 Uploading image to Cloudinary...`);
      const tempSlug = generateSlug(finalArticle.title, `temp-${Date.now()}`);
      const publicId = generateImagePublicId(tempSlug);
      
      const uploadedUrl = await uploadImageToCloudinary(
        cloudinaryImageUrl,
        'lol-news/perplexity',
        publicId
      );
      
      if (uploadedUrl) {
        cloudinaryImageUrl = uploadedUrl;
      }
    }

    // Guardar en Supabase
    const timestamp = Date.now();
    const uniqueId = `${timestamp}-${Math.random().toString(36).substr(2, 9)}`;
    
    const articleData = {
      id: uniqueId,
      title: finalArticle.title,
      summary: finalArticle.summary,
      content: finalArticle.content,
      category: article.category,
      source: article.source,
      source_url: article.sourceUrl,
      slug: generateSlug(finalArticle.title, uniqueId),
      image_url: cloudinaryImageUrl,
      scraped_content: finalArticle.scraped_content,
      date: new Date().toISOString(),
    };

    console.log(`💾 Saving to database...`);
    const { error } = await supabase
      .from('news')
      .insert([articleData]);

    if (error) {
      console.error(`❌ Database error:`, error);
      throw error;
    }

    console.log(`✅ Article saved successfully!`);

    // Auto-share a Twitter (sin esperar, no bloquear respuesta)
    fetch('https://endofseasontracker.com/api/social/auto-share', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.CRON_SECRET}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: finalArticle.title,
        slug: articleData.slug,
        category: article.category,
        summary: finalArticle.summary,
      }),
    }).catch(error => {
      console.error('⚠️ Auto-share failed (non-blocking):', error);
    });

    return NextResponse.json({
      success: true,
      article: {
        id: uniqueId,
        title: finalArticle.title,
        slug: articleData.slug,
        category: article.category,
      },
    });
  } catch (error) {
    console.error('❌ Error processing article:', error);
    return NextResponse.json(
      { error: 'Failed to process article', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
