import type { HeroImage } from '@/lib/sanity/queries';
import type { PortableTextBlockInput } from './types';
import { blocksToPlainText, countHeadings } from './rewrite-article';

export interface QualityGateInput {
  title: string;
  excerpt: string;
  blocks: PortableTextBlockInput[];
  sourceUrl: string;
  heroImage?: HeroImage | null;
  scrapedContent?: string;
  /** Minimum body word count. Defaults to 120; Perplexity items allow shorter posts. */
  minWords?: number;
}

export interface QualityGateResult {
  pass: boolean;
  reasons: string[];
}

function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

function duplicateRatio(a: string, b: string): number {
  const wordsA = new Set(a.toLowerCase().split(/\s+/).filter(Boolean));
  const wordsB = b.toLowerCase().split(/\s+/).filter(Boolean);
  if (wordsB.length === 0) return 0;

  let overlap = 0;
  for (const word of wordsB) {
    if (wordsA.has(word)) overlap += 1;
  }

  return overlap / wordsB.length;
}

export function runQualityGate(input: QualityGateInput): QualityGateResult {
  const reasons: string[] = [];
  const bodyText = blocksToPlainText(input.blocks);
  const words = wordCount(bodyText);

  if (input.title.length < 10 || input.title.length > 120) {
    reasons.push('title length must be 10-120 characters');
  }

  if (input.excerpt.length < 80 || input.excerpt.length > 320) {
    reasons.push('excerpt must be 80-320 characters');
  }

  const minWords = input.minWords ?? 120;
  if (words < minWords) {
    reasons.push(`body content too short (${words} words, need ${minWords}+)`);
  }

  if (countHeadings(input.blocks) < 1) {
    reasons.push('body must contain at least 1 heading');
  }

  if (!input.heroImage?.url || !input.heroImage.alt) {
    reasons.push('hero image and alt text are required');
  }

  if (!input.sourceUrl.startsWith('http')) {
    reasons.push('source URL must be valid');
  }

  if (input.scrapedContent && words >= 80) {
    const ratio = duplicateRatio(input.scrapedContent, bodyText);
    // LoL news shares many proper nouns with the source — only reject near-verbatim copies
    if (ratio > 0.95 && words < 200) {
      reasons.push('content too similar to scraped source');
    }
  }

  return {
    pass: reasons.length === 0,
    reasons,
  };
}
