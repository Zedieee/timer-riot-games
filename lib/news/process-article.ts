import { scrapeArticleContent, UnsupportedNewsUrlError } from './scraper';
import { rewriteArticleToPortableText } from './rewrite-article';
import { runQualityGate } from './quality-gate';
import { resolveHeroImage } from './image';
import { publishArticleToSanity, triggerAutoShare } from './publish-to-sanity';
import { markSourcePublished } from './queue';
import { getUnsupportedNewsReason } from './url-policy';
import type { NewsCandidate, ProcessResult } from './types';

function normalizeExcerpt(excerpt: string, fallback: string): string {
  let value = excerpt.trim();

  if (value.length < 80) {
    value = `${value} ${fallback}`.trim().slice(0, 320);
  }

  if (value.length < 80) {
    value = value.padEnd(80, '.');
  }

  return value.slice(0, 320);
}

function normalizeTitle(title: string): string {
  let value = title.trim();
  if (value.length < 10) {
    value = `${value} — LoL News`;
  }
  if (value.length > 120) {
    value = `${value.slice(0, 117)}...`;
  }
  return value;
}

export async function processNewsCandidate(candidate: NewsCandidate): Promise<ProcessResult> {
  try {
    const scraped = await scrapeArticleContent(candidate.sourceUrl);

    if (!scraped || scraped.content.length < 200) {
      return { success: false, reason: 'Insufficient scraped content', permanent: false };
    }

    const rewritten = await rewriteArticleToPortableText(
      scraped.content,
      scraped.title || candidate.title,
      candidate.category,
      candidate.sourceName,
      candidate.sourceUrl
    );

    const title = normalizeTitle(rewritten.title);
    const excerpt = normalizeExcerpt(rewritten.excerpt, scraped.content);

    const slugSeed = title.toLowerCase().replace(/\s+/g, '-').slice(0, 40);
    const heroImage = await resolveHeroImage({
      scrapedImage: scraped.image,
      listThumbnail: candidate.imageUrl,
      category: candidate.category,
      title,
      slugSeed,
      pageUrl: candidate.sourceUrl,
    });

    const gate = runQualityGate({
      title,
      excerpt,
      blocks: rewritten.blocks,
      sourceUrl: candidate.sourceUrl,
      heroImage,
      scrapedContent: scraped.content,
    });

    if (!gate.pass) {
      return { success: false, reason: gate.reasons.join('; '), permanent: false };
    }

    const published = await publishArticleToSanity({
      title,
      excerpt,
      blocks: rewritten.blocks,
      category: candidate.category,
      sourceName: candidate.sourceName,
      sourceUrl: candidate.sourceUrl,
      heroImage,
      gameTags: candidate.gameTags,
      publishedAt: candidate.publishedAt || scraped.date,
    });

    await triggerAutoShare({
      title: published.title,
      slug: published.slug,
      category: candidate.category,
      summary: excerpt,
    });

    return {
      success: true,
      slug: published.slug,
      title: published.title,
    };
  } catch (error) {
    if (error instanceof UnsupportedNewsUrlError) {
      return { success: false, reason: error.message, permanent: true };
    }

    const unsupported = getUnsupportedNewsReason(candidate.sourceUrl);
    if (unsupported) {
      return { success: false, reason: unsupported, permanent: true };
    }

    const message = error instanceof Error ? error.message : 'Unknown processing error';

    if (message.includes('already exists')) {
      await markSourcePublished(candidate.sourceUrl);
      return {
        success: true,
        title: candidate.title,
        reason: 'Already published (synced)',
      };
    }

    const permanent =
      message.includes('not configured');

    return {
      success: false,
      reason: message,
      permanent,
    };
  }
}
