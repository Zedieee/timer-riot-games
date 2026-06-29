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
import { fetchApexCutoff, type ApexTier } from '@/lib/riot/apex-cutoff';
import type { RiotRegion } from '@/lib/decay/types';

// Rendered on demand (not prerendered at build) so it always reads the latest
// Supabase snapshot at request time, then cached for a short window.
export const revalidate = 300;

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
    return { title: 'LP Cutoff Not Found' };
  }

  const tierLabel = TIER_LABELS[tier];
  const regionLabel = REGION_LABELS[region];

  return pageMetadata({
    title: `${tierLabel} LP Cutoff in ${region} (${regionLabel}) – Live Tracker`,
    description: `How much LP you need to reach ${tierLabel} on ${region} (${regionLabel}) right now. Live cutoff from the Riot ranked ladder, updated every 30 minutes, with a 30-day trend chart.`,
    path: `/lp-cutoff/${regionSlug(region)}/${tier}`,
    keywords: [
      `${region} ${tierLabel} cutoff`,
      `${tierLabel} LP ${region}`,
      `how much LP for ${tierLabel} ${region}`,
      'lol challenger cutoff',
      'grandmaster lp cutoff',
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
  cutoffLp: number | null
): FaqItem[] {
  const tierLabel = TIER_LABELS[tier];
  const regionLabel = REGION_LABELS[region];
  const lpText = cutoffLp !== null ? `${cutoffLp} LP` : 'a live LP value';

  return [
    {
      question: `How much LP do you need for ${tierLabel} on ${region}?`,
      answer: `You currently need about ${lpText} to reach ${tierLabel} on ${region} (${regionLabel}). The cutoff is the LP of the last player inside the ${tierLabel} slots and shifts as the ladder moves.`,
    },
    {
      question: `How is the ${tierLabel} cutoff calculated?`,
      answer: `${tierLabel} is capped by slots, so we rank every apex player (Challenger, Grandmaster and Master) by League Points using Riot's official League API and read the LP at the ${tierLabel} cutoff position. This avoids counting decayed players Riot has not demoted yet. We refresh it every 30 minutes.`,
    },
    {
      question: `Does the ${tierLabel} LP cutoff change during the day?`,
      answer: `Yes. As players win and lose ranked games the cutoff rises and falls. The 30-day chart on this page shows the trend so you can plan your climb.`,
    },
  ];
}

export default async function LpCutoffPage({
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

  let series = await getCutoffSnapshots(region, tier, 30);

  // Before the cron has stored any history, compute the cutoff live from Riot so
  // the page never shows an empty "syncing" state. The chart still needs a few
  // stored readings to render a trend.
  if (series.length === 0) {
    try {
      const live = await fetchApexCutoff(region, tier);
      if (live) {
        series = [
          {
            cutoffLp: live.cutoffLp,
            playerCount: live.playerCount,
            capturedAt: new Date().toISOString(),
          },
        ];
      }
    } catch (error) {
      console.error(`Live cutoff fallback failed (${region}/${tier}):`, error);
    }
  }

  const { latest, deltaLp, comparisonHours } = summarizeCutoff(series, 48);

  const faqItems = buildFaq(region, tier, latest?.cutoffLp ?? null);
  const otherTier: ApexTier = tier === 'challenger' ? 'grandmaster' : 'challenger';
  const otherRegions = CUTOFF_REGIONS.filter((r) => r !== region);

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#000000] to-[#0A0E12] flex flex-col">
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
        <section className="text-center mb-8">
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-[#F0E6D2] uppercase">
            How much <span className="text-[#C8AA6E]">LP</span> to reach {tierLabel} in {region}?
          </h1>
          <p className="mt-3 text-sm md:text-base text-[#A09B8C] max-w-2xl mx-auto leading-relaxed">
            Live cutoff for {regionLabel}. Pick your server and rank to see exactly how much League Points you need.
          </p>
        </section>

        <div className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-2xl p-6 sm:p-8">
          <LpCutoffSelector region={region} tier={tier} />

          <div className="mt-8 text-center">
            <p className="text-sm uppercase tracking-[0.14em] text-[#A09B8C]">You will need</p>
            <p className="mt-2 text-5xl md:text-6xl font-extrabold text-[#F0E6D2]">
              {latest ? `${latest.cutoffLp} LP` : '—'}
            </p>

            {deltaLp !== null ? (
              <p
                className={`mt-2 text-sm font-semibold ${
                  deltaLp >= 0 ? 'text-emerald-400' : 'text-red-400'
                }`}
              >
                {deltaLp >= 0 ? '+' : ''}
                {deltaLp} LP since {comparisonHours} hours ago
              </p>
            ) : null}

            {latest ? (
              <p className="mt-1 text-xs text-[#5B5A56]">
                {latest.playerCount} {tierLabel} players · last updated{' '}
                {formatUpdatedAgo(latest.capturedAt)}
              </p>
            ) : (
              <p className="mt-1 text-xs text-[#5B5A56]">
                Data is syncing — check back shortly.
              </p>
            )}
          </div>
        </div>

        <div className="mt-8">
          <LpCutoffChart
            series={series}
            title={`${region} ${tierLabel} LP cutoff — last 30 days`}
          />
        </div>

        <section className="mt-10 bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-6">
          <h2 className="text-lg font-semibold text-[#F0E6D2] tracking-tight mb-2">
            Other cutoffs
          </h2>
          <p className="text-sm text-[#A09B8C] mb-3">
            Compare with{' '}
            <Link
              href={`/lp-cutoff/${regionSlug(region)}/${otherTier}`}
              className="text-[#C8AA6E] hover:text-[#F0E6D2] underline-offset-2 hover:underline"
            >
              {region} {TIER_LABELS[otherTier]}
            </Link>{' '}
            or switch server:
          </p>
          <div className="flex flex-wrap gap-2">
            {otherRegions.map((r) => (
              <Link
                key={r}
                href={`/lp-cutoff/${regionSlug(r)}/${tier}`}
                className="rounded-lg border border-[rgba(200,170,110,0.16)] px-3 py-1.5 text-xs font-semibold text-[#A09B8C] hover:text-[#F0E6D2] hover:border-[#C8AA6E] transition-colors"
              >
                {r} {tierLabel}
              </Link>
            ))}
          </div>
          <p className="mt-4 text-sm text-[#A09B8C]">
            Climbing for the reset? Check the{' '}
            <Link href="/lol-season-end" className="text-[#C8AA6E] hover:text-[#F0E6D2] underline-offset-2 hover:underline">
              season end countdown
            </Link>{' '}
            and the{' '}
            <Link href="/lol-decay-calculator" className="text-[#C8AA6E] hover:text-[#F0E6D2] underline-offset-2 hover:underline">
              LP decay calculator
            </Link>
            .
          </p>
        </section>

        <section className="mt-10">
          <h2 className="text-2xl font-bold text-[#F0E6D2] mb-4 tracking-tight">
            {tierLabel} cutoff FAQ
          </h2>
          <div className="space-y-3">
            {faqItems.map((item) => (
              <details
                key={item.question}
                className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-5"
              >
                <summary className="cursor-pointer text-[#F0E6D2] font-semibold">
                  {item.question}
                </summary>
                <p className="mt-2 text-sm text-[#A09B8C] leading-relaxed">{item.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <p className="text-center text-[11px] text-[#5B5A56] mt-10">
          Data sourced from the Riot Games League API ·{' '}
          <a
            href={absoluteUrl(`/api/lp-cutoff?region=${region}&tier=${tier}`)}
            className="hover:text-[#A09B8C] underline-offset-2 hover:underline"
          >
            JSON API
          </a>
        </p>
      </main>
    </div>
  );
}
