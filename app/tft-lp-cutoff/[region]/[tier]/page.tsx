import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Navigation from '@/app/components/Navigation';
import AdSense from '@/app/components/AdSense';
import LpCutoffChart from '@/app/components/LpCutoffChart';
import LpCutoffSelector from '@/app/components/LpCutoffSelector';
import { FaqJsonLd, type FaqItem } from '@/lib/seo/faq-json-ld';
import { pageMetadata, absoluteUrl } from '@/lib/seo/site';
import {
  CUTOFF_REGIONS,
  REGION_LABELS,
  TIER_LABELS,
  parseRegionSlug,
  parseTierSlug,
  regionSlug,
} from '@/lib/cutoff/config';
import { getCutoffSnapshots } from '@/lib/cutoff/storage';
import { summarizeCutoff } from '@/lib/cutoff/summarize';
import { TFT_RANKED_QUEUE_TYPE } from '@/lib/decay/queues';
import type { ApexTier } from '@/lib/riot/apex-cutoff';
import type { RiotRegion } from '@/lib/decay/types';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const BASE_PATH = '/tft-lp-cutoff';

type RouteParams = { region: string; tier: string };

export async function generateMetadata({
  params,
}: {
  params: Promise<RouteParams>;
}): Promise<Metadata> {
  const { region: regionParam, tier: tierParam } = await params;
  const region = parseRegionSlug(regionParam);
  const tier = parseTierSlug(tierParam);

  if (!region || !tier) {
    return { title: 'TFT LP Cutoff Not Found' };
  }

  const tierLabel = TIER_LABELS[tier];
  const regionLabel = REGION_LABELS[region];

  return pageMetadata({
    title: `TFT ${tierLabel} LP Cutoff in ${region} (${regionLabel}) – Live Tracker`,
    description: `How much LP you need for TFT ${tierLabel} on ${region} (${regionLabel}). Live Teamfight Tactics ranked cutoff, updated every 30 minutes, with a 30-day trend.`,
    path: `${BASE_PATH}/${regionSlug(region)}/${tier}`,
    keywords: [
      `tft ${tierLabel.toLowerCase()} cutoff ${region}`,
      `tft ${tierLabel.toLowerCase()} lp ${region}`,
      `how much lp for tft ${tierLabel.toLowerCase()}`,
      'tft challenger cutoff',
      'tft grandmaster lp',
    ],
  });
}

function formatUpdatedAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const minutes = Math.max(0, Math.round(diffMs / 60000));
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
}

function buildFaq(
  region: RiotRegion,
  tier: ApexTier,
  targetLp: number | null
): FaqItem[] {
  const tierLabel = TIER_LABELS[tier];
  const regionLabel = REGION_LABELS[region];
  const targetText = targetLp !== null
    ? `${targetLp} LP would beat the latest estimated cutoff.`
    : 'The target will appear after the next cutoff update.';

  return [
    {
      question: `How much LP do you need for TFT ${tierLabel} on ${region}?`,
      answer: `${targetText} Promotion to TFT ${tierLabel} in ${regionLabel} also depends on the ladder update and Riot’s eligibility rules.`,
    },
    {
      question: `How is the TFT ${tierLabel} cutoff calculated?`,
      answer: `We estimate the TFT ${tierLabel} cutoff by sorting the ranked Challenger, Grandmaster and Master entries by LP and using the number of occupied spots reported by Riot. The target to beat the estimated cutoff is one LP higher. We refresh it every 30 minutes.`,
    },
    {
      question: `Is the TFT ${tierLabel} cutoff the same as League of Legends?`,
      answer: `No. Teamfight Tactics and League of Legends use separate ladders, so the LP to reach ${tierLabel} on ${region} is different in each game. This page tracks TFT ranked only.`,
    },
  ];
}

export default async function TftLpCutoffPage({
  params,
}: {
  params: Promise<RouteParams>;
}) {
  const { region: regionParam, tier: tierParam } = await params;
  const region = parseRegionSlug(regionParam);
  const tier = parseTierSlug(tierParam);

  if (!region || !tier) {
    notFound();
  }

  const tierLabel = TIER_LABELS[tier];
  const regionLabel = REGION_LABELS[region];

  const { snapshots: series, status } = await getCutoffSnapshots(region, tier, 30, TFT_RANKED_QUEUE_TYPE);
  const { latest, deltaLp, comparisonHours } = summarizeCutoff(series, 48);

  const targetLp = latest?.targetLp ?? null;
  const faqItems = buildFaq(region, tier, targetLp);
  const otherTier: ApexTier = tier === 'challenger' ? 'grandmaster' : 'challenger';
  const otherRegions = CUTOFF_REGIONS.filter((r) => r !== region);

  return (
    <div className="min-h-screen bg-site-canvas flex flex-col">
      <Navigation />
      <FaqJsonLd items={faqItems} />

      <div className="hidden xl:block">
        <div className="fixed left-6 top-1/2 -translate-y-1/2 z-20">
          <AdSense adSlot="2056946334" style={{ display: 'block', width: 160, height: 600 }} />
        </div>
      </div>
      <div className="hidden xl:block">
        <div className="fixed right-6 top-1/2 -translate-y-1/2 z-20">
          <AdSense adSlot="2152315107" style={{ display: 'block', width: 160, height: 600 }} />
        </div>
      </div>

      <main className="max-w-[960px] mx-auto px-6 sm:px-8 py-12 sm:py-16 flex-1 w-full" role="main">
        <section className="mb-8 max-w-xl">
          <h1 className="text-3xl text-site-text md:text-4xl">
            How much <span className="text-site-accent">LP</span> for TFT {tierLabel} in {region}?
          </h1>
          <p className="mt-3 text-sm md:text-base text-site-muted leading-relaxed">
            Live Teamfight Tactics cutoff for {regionLabel}. Pick your server and rank to see the estimated cutoff and the LP target to beat it.
          </p>
        </section>

        <div className="bg-site-surface border border-site-contrast/10 rounded-2xl p-6 sm:p-8">
          <LpCutoffSelector region={region} tier={tier} basePath={BASE_PATH} />

          <div className="mt-8 text-center">
            <p className="text-sm uppercase tracking-[0.14em] text-site-muted">{latest && targetLp === null ? 'Last recorded reading' : 'Estimated LP cutoff'}</p>
            <p className="font-display mt-2 text-5xl text-site-text md:text-6xl">
              {latest ? `${latest.cutoffLp} LP` : '—'}
            </p>
            <p className="mt-2 text-sm text-site-muted">
              {targetLp === null ? 'Target unavailable until the next cutoff update.' : `Target to beat the cutoff: ${targetLp} LP`}
            </p>

            {deltaLp !== null ? (
              <p
                className={`mt-2 text-sm font-semibold ${
                  deltaLp >= 0 ? 'text-site-positive' : 'text-site-error'
                }`}
              >
                {deltaLp >= 0 ? '+' : ''}
                {deltaLp} LP since {comparisonHours} hours ago
              </p>
            ) : null}

            {latest ? (
              <p className="mt-1 text-xs text-site-dim">
                {latest.playerCount} TFT {tierLabel} players · last updated{' '}
                {formatUpdatedAgo(latest.capturedAt)}
              </p>
            ) : (
              <p className="mt-1 text-xs text-site-dim">
                {status === 'unavailable' ? 'Cutoff history is temporarily unavailable.' : 'Data is syncing — check back shortly.'}
              </p>
            )}
          </div>
        </div>

        <div className="mt-8">
          <LpCutoffChart
            series={series}
            title={`${region} TFT ${tierLabel} LP cutoff — last 30 days`}
          />
        </div>

        <section className="mt-10 border-t border-site-contrast/10 pt-8">
          <h2 className="text-lg text-site-text mb-2">Other TFT cutoffs</h2>
          <p className="text-sm text-site-muted mb-3">
            Compare with{' '}
            <Link
              href={`${BASE_PATH}/${regionSlug(region)}/${otherTier}`}
              className="text-site-text underline decoration-site-accent/50 underline-offset-4 hover:decoration-site-accent"
            >
              TFT {TIER_LABELS[otherTier]} on {region}
            </Link>{' '}
            or switch server:
          </p>
          <div className="flex flex-wrap gap-2">
            {otherRegions.map((r) => (
              <Link
                key={r}
                href={`${BASE_PATH}/${regionSlug(r)}/${tier}`}
                className="rounded-lg border border-site-contrast/10 px-3 py-1.5 text-xs font-semibold text-site-muted hover:text-site-text hover:border-site-accent/70 transition-colors"
              >
                {r} TFT {tierLabel}
              </Link>
            ))}
          </div>
          <p className="mt-4 text-sm text-site-muted">
            Planning the set reset? Check the{' '}
            <Link href="/tft" className="text-site-text underline decoration-site-accent/50 underline-offset-4 hover:decoration-site-accent">
              TFT set end timer
            </Link>{' '}
            and the{' '}
            <Link href="/tft-decay-calculator" className="text-site-text underline decoration-site-accent/50 underline-offset-4 hover:decoration-site-accent">
              TFT decay calculator
            </Link>
            . League of Legends uses a different ladder:{' '}
            <Link
              href={`/lp-cutoff/${regionSlug(region)}/${tier}`}
              className="text-site-text underline decoration-site-accent/50 underline-offset-4 hover:decoration-site-accent"
            >
              {region} {tierLabel} LP cutoff
            </Link>
            .
          </p>
        </section>

        <section className="mt-10">
          <h2 className="text-2xl text-site-text mb-4">TFT {tierLabel} cutoff FAQ</h2>
          <div className="space-y-3">
            {faqItems.map((item) => (
              <details
                key={item.question}
                className="border-t border-site-contrast/10 py-4"
              >
                <summary className="cursor-pointer text-site-text font-semibold">
                  {item.question}
                </summary>
                <p className="mt-2 text-sm text-site-muted leading-relaxed">{item.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <p className="text-center text-[11px] text-site-dim mt-10">
          Data sourced from the Riot Games TFT League API ·{' '}
          <a
            href={absoluteUrl(`/api/tft-lp-cutoff?region=${region}&tier=${tier}`)}
            className="hover:text-site-muted underline-offset-2 hover:underline"
          >
            JSON API
          </a>
        </p>
      </main>
    </div>
  );
}
