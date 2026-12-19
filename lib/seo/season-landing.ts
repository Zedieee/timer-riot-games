import { getRanked2026Status, getRegionalSeason, RANKED_REFERENCE_REGION, type RankedRegion } from '@/lib/riot/ranked-calendar';
import type { LolSplit } from '@/lib/riot/lol-schedule';
import { RANKED_2026_REWARDS } from '@/lib/riot/ranked-rewards';
import type { Metadata } from 'next';
import type { FaqItem } from '@/lib/seo/faq-json-ld';
import { pageMetadata, SITE_NAME } from '@/lib/seo/site';

export function formatSeasonEndLabel(
  endDate: string,
  locale: string = 'en-US',
  timeZone?: string
): string {
  return new Date(endDate).toLocaleDateString(locale, {
    timeZone,
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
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

export function describeRankedSeason(
  season: { startDate: string; endDate: string; splits?: LolSplit[] },
  now: Date,
  region?: RankedRegion,
  locale = 'en-US'
) {
  const regional = getRegionalSeason(season, region ?? RANKED_REFERENCE_REGION);
  const { endDate } = regional.season;
  const timeZone = region || regional.cutoff ? regional.timeZone : undefined;
  const year = new Date(season.startDate).getUTCFullYear();
  const endLabel = formatSeasonEndLabel(endDate, locale, timeZone ?? 'UTC');
  const cutoffLabel = timeZone ? formatSeasonEndTime(endDate, timeZone, locale) : endLabel;
  const phase = regional.cutoff
    ? getRanked2026Status(regional.cutoff, now).phase
    : now >= new Date(endDate) ? 'ended' : 'before-close';
  const server = region ?? (regional.cutoff ? RANKED_REFERENCE_REGION : undefined);
  const subject = server ? `Ranked ${year} for ${server}` : `Ranked ${year}`;
  const summary = phase === 'ended'
    ? `${subject} ended on ${cutoffLabel}.`
    : phase === 'closing'
      ? `${subject} is closing. The published cutoff is ${cutoffLabel}.`
      : `${subject} is scheduled to end on ${cutoffLabel}.`;

  return { year, endLabel, cutoffLabel, phase, summary, timeZone };
}

export function buildRankedLandingMetadata(input: {
  path: string;
  season: ReturnType<typeof describeRankedSeason>;
  region?: RankedRegion;
  titlePrefix?: string;
  keywords: string[];
}): Metadata {
  const { year, endLabel, phase, summary } = input.season;
  const region = input.region ? ` in ${input.region}` : '';
  const status = phase === 'ended' ? 'Season Ended' : phase === 'closing' ? 'Season Closing' : 'Countdown';
  const titlePrefix = input.titlePrefix ?? `LoL Ranked Season End${region}`;
  return buildSeasonEndMetadata({
    path: input.path,
    title: `${titlePrefix} (${year}) · ${status} · ${endLabel}`,
    description: summary,
    keywords: [...input.keywords, `LoL Ranked ${year}`],
  });
}

export function buildRegionFaqItems(input: {
  region: RankedRegion;
  season: ReturnType<typeof describeRankedSeason>;
}): FaqItem[] {
  const { region, season } = input;
  return [
    {
      question: `When does the LoL ranked season end on ${region} servers?`,
      answer: season.summary,
    },
    {
      question: `What time does the season end in ${region}?`,
      answer: `The cutoff shown for ${region} is ${season.cutoffLabel} in the server's time zone.`,
    },
    {
      question: `What are the Ranked 2026 reward requirements in ${region}?`,
      answer: RANKED_2026_REWARDS.eligibility,
    },
    {
      question: 'Where can I track split endings and TFT set endings?',
      answer: 'Use the split selector for split countdowns and the TFT set end page for Teamfight Tactics.',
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
