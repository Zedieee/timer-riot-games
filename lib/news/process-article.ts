import { scrapeArticle } from './scraper';
import { scrapeRiotArticle } from './riot-sources';
import { rewriteArticleToPortableText } from './rewrite-article';
import { runQualityGate } from './quality-gate';
import { resolveHeroImage } from './image';
import { publishArticleToSanity, triggerAutoShare } from './publish-to-sanity';
import type { NewsCandidate, ProcessResult } from './types';

function normalizeExcerpt(excerpt: string, fallback: string): string {
  let value = excerpt.trim();

  if (value.length < 120) {
    value = `${value} ${fallback}`.trim().slice(0, 280);
  }

  if (value.length < 120) {
    value = value.padEnd(120, '.');
  }

  return value.slice(0, 280);
}

export async function processNewsCandidate(candidate: NewsCandidate): Promise<ProcessResult> {
  try {
    const isRiotSource = candidate.sourceUrl.includes('leagueoflegends.com') ||
      candidate.sourceUrl.includes('riotgames.com') ||
      candidate.sourceUrl.includes('teamfighttactics.leagueoflegends.com');

    const scraped = isRiotSource
      ? await scrapeRiotArticle(candidate.sourceUrl)
      : await scrapeArticle(candidate.sourceUrl);

    if (!scraped || scraped.content.length < 200) {
      return { success: false, reason: 'Insufficient scraped content' };
    }

    const rewritten = await rewriteArticleToPortableText(
      scraped.content,
      scraped.title || candidate.title,
      candidate.category,
      candidate.sourceName,
      candidate.sourceUrl
    );

    const excerpt = normalizeExcerpt(rewritten.excerpt, scraped.content);

    const slugSeed = rewritten.title.toLowerCase().replace(/\s+/g, '-').slice(0, 40);
    const heroImage = await resolveHeroImage({
      scrapedImage: scraped.image,
      listThumbnail: candidate.imageUrl,
      category: candidate.category,
      title: rewritten.title,
      slugSeed,
    });

    const gate = runQualityGate({
      title: rewritten.title,
      excerpt,
      blocks: rewritten.blocks,
      sourceUrl: candidate.sourceUrl,
      heroImage,
      scrapedContent: scraped.content,
    });

    if (!gate.pass) {
      return { success: false, reason: gate.reasons.join('; ') };
    }

    const published = await publishArticleToSanity({
      title: rewritten.title,
      excerpt,
      blocks: rewritten.blocks,
      category: candidate.category,
      sourceName: candidate.sourceName,
      sourceUrl: candidate.sourceUrl,
      heroImage: heroImage!,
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
    return {
      success: false,
      reason: error instanceof Error ? error.message : 'Unknown processing error',
    };
  }
}
