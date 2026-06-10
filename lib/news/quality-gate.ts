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
}

export interface QualityGateResult {
  pass: boolean;
  reasons: string[];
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

  if (input.title.length < 20 || input.title.length > 120) {
    reasons.push('title length must be 20-120 characters');
  }

  if (input.excerpt.length < 120 || input.excerpt.length > 280) {
    reasons.push('excerpt must be 120-280 characters');
  }

  if (bodyText.length < 600) {
    reasons.push('body content too short');
  }

  if (countHeadings(input.blocks) < 2) {
    reasons.push('body must contain at least 2 headings');
  }

  if (!input.heroImage?.url || !input.heroImage.alt) {
    reasons.push('hero image and alt text are required');
  }

  if (!input.sourceUrl.startsWith('http')) {
    reasons.push('source URL must be valid');
  }

  if (input.scrapedContent) {
    const ratio = duplicateRatio(input.scrapedContent, bodyText);
    if (ratio > 0.8) {
      reasons.push('content too similar to scraped source');
    }
  }

  return {
    pass: reasons.length === 0,
    reasons,
  };
}
