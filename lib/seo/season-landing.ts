import type { Metadata } from 'next';
import type { FaqItem } from '@/lib/seo/faq-json-ld';
import { pageMetadata, SITE_NAME } from '@/lib/seo/site';

export function formatSeasonEndLabel(
  endDate: string,
  locale: string = 'en-US'
): string {
  return new Date(endDate).toLocaleDateString(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function getSeasonYear(endDate: string): number {
  return new Date(endDate).getUTCFullYear();
}

export function formatSeasonEndTime(
  endDate: string,
  timeZone: string,
  locale: string = 'en-US'
): string {
  return new Date(endDate).toLocaleString(locale, {
    timeZone,
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  });
}

export type RegionCode = 'na' | 'euw' | 'lan';

const regionShortLabels: Record<RegionCode, string> = {
  na: 'NA',
  euw: 'EUW',
  lan: 'LAN',
};

export function buildRegionFaqItems(input: {
  region: RegionCode;
  endLabel: string;
  localTimeLabel: string;
  seasonName: string;
}): FaqItem[] {
  const region = regionShortLabels[input.region];

  return [
    {
      question: `When does the LoL ranked season end on ${region} servers?`,
      answer: `The current League of Legends ranked season (${input.seasonName}) ends on ${input.endLabel} for ${region} players. The live countdown above shows the exact time remaining before the ranked reset.`,
    },
    {
      question: `What time does the season end in ${region}?`,
      answer: `On ${region}, the season end countdown reaches zero at ${input.localTimeLabel}. Riot synchronizes the global end date, but the clock displays in your local server timezone.`,
    },
    {
      question: `Do ${region} players get different season rewards?`,
      answer:
        'No. End-of-season rewards are the same across all regions. Rewards are based on your highest rank during the season with Honor Level 2 or higher.',
    },
    {
      question: `Where can I track split resets and TFT set ends?`,
      answer:
        'Use the split selector on the timer for split-specific countdowns, or visit the ranked reset page and TFT set end countdown for other reset dates.',
    },
  ];
}

export function buildSeasonEndMetadata(input: {
  path: string;
  title: string;
  description: string;
  keywords: string[];
  ogTitle?: string;
}): Metadata {
  return pageMetadata({
    path: input.path,
    title: input.title,
    description: input.description,
    keywords: input.keywords,
    openGraph: {
      title: input.ogTitle ?? input.title,
      description: input.description,
      type: 'website',
      siteName: SITE_NAME,
    },
    twitter: {
      card: 'summary_large_image',
      title: input.ogTitle ?? input.title,
      description: input.description,
    },
  });
}
