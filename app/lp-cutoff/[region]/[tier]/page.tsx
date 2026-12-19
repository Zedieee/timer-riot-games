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
import type { ApexTier } from '@/lib/riot/apex-cutoff';
import type { RiotRegion } from '@/lib/decay/types';

// Always read the latest Supabase snapshots on each request (no ISR stale window).
// The cron writes every 30 minutes; caching here previously masked fresh inserts.
export const dynamic = 'force-dynamic';
export const revalidate = 0;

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
  targetLp: number | null
): FaqItem[] {
  const tierLabel = TIER_LABELS[tier];
  const regionLabel = REGION_LABELS[region];
  const targetText = targetLp !== null
    ? `${targetLp} LP would beat the latest estimated cutoff.`
    : 'The target will appear after the next cutoff update.';

  return [
    {
      question: `How much LP do you need for ${tierLabel} on ${region}?`,
      answer: `${targetText} Promotion to ${tierLabel} in ${regionLabel} also depends on the ladder update and Riot’s eligibility rules.`,
    },
    {
      question: `How is the ${tierLabel} cutoff calculated?`,
      answer: `${tierLabel} is capped by slots. We rank Challenger, Grandmaster and Master by LP, see which decayed players fall out and which players below them take those spots, then use the LP of the last player who keeps a spot as the cutoff. The target to beat it is one LP higher. We refresh it every 30 minutes.`,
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

  // Read only from our stored snapshots (populated by the cron). The Riot API is
  // never called from page/request traffic so we stay well within rate limits.
  const { snapshots: series, status } = await getCutoffSnapshots(region, tier, 30);
  const { latest, deltaLp, comparisonHours } = summarizeCutoff(series, 48);

  const targetLp = latest?.targetLp ?? null;
  const faqItems = buildFaq(region, tier, targetLp);
  const otherTier: ApexTier = tier === 'challenger' ? 'grandmaster' : 'challenger';
  const otherRegions = CUTOFF_REGIONS.filter((r) => r !== region);

  return (
    <div className="min-h-screen bg-[#090B10] flex flex-col">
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
          <h1 className="text-3xl text-[#EDE8DC] md:text-4xl">
            How much <span className="text-[#E0C17A]">LP</span> to reach {tierLabel} in {region}?
          </h1>
          <p className="mt-3 text-sm md:text-base text-[#9C978E] max-w-2xl mx-auto leading-relaxed">
            Live cutoff for {regionLabel}. Pick your server and rank to see the estimated cutoff and the LP target to beat it.
          </p>
        </section>

        <div className="bg-[#12151C] border border-white/10 rounded-2xl p-6 sm:p-8">
          <LpCutoffSelector region={region} tier={tier} />

          <div className="mt-8 text-center">
            <p className="text-sm uppercase tracking-[0.14em] text-[#9C978E]">{latest && targetLp === null ? 'Last recorded reading' : 'Estimated LP cutoff'}</p>
            <p className="font-display mt-2 text-5xl text-[#EDE8DC] md:text-6xl">
              {latest ? `${latest.cutoffLp} LP` : '—'}
            </p>
            <p className="mt-2 text-sm text-[#9C978E]">
              {targetLp === null ? 'Target unavailable until the next cutoff update.' : `Target to beat the cutoff: ${targetLp} LP`}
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
              <p className="mt-1 text-xs text-[#6E6A63]">
                {latest.playerCount} {tierLabel} players · last updated{' '}
                {formatUpdatedAgo(latest.capturedAt)}
              </p>
            ) : (
              <p className="mt-1 text-xs text-[#6E6A63]">
                {status === 'unavailable' ? 'Cutoff history is temporarily unavailable.' : 'Data is syncing — check back shortly.'}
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

        <section className="mt-10 bg-[#12151C] border border-white/10 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-[#EDE8DC] tracking-tight mb-2">
            Other cutoffs
          </h2>
          <p className="text-sm text-[#9C978E] mb-3">
            Compare with{' '}
            <Link
              href={`/lp-cutoff/${regionSlug(region)}/${otherTier}`}
              className="text-[#EDE8DC] underline decoration-[#E0C17A]/50 underline-offset-4 hover:decoration-[#E0C17A]"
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
                className="rounded-lg border border-white/10 px-3 py-1.5 text-xs font-semibold text-[#9C978E] hover:text-[#EDE8DC] hover:border-[#E0C17A]/70 transition-colors"
              >
                {r} {tierLabel}
              </Link>
            ))}
          </div>
          <p className="mt-4 text-sm text-[#9C978E]">
            Climbing for the reset? Check the{' '}
            <Link href="/lol-season-end" className="text-[#EDE8DC] underline decoration-[#E0C17A]/50 underline-offset-4 hover:decoration-[#E0C17A]">
              season end countdown
            </Link>{' '}
            and the{' '}
            <Link href="/lol-decay-calculator" className="text-[#EDE8DC] underline decoration-[#E0C17A]/50 underline-offset-4 hover:decoration-[#E0C17A]">
              LP decay calculator
            </Link>
            . Teamfight Tactics has its own ladder:{' '}
            <Link
              href={`/tft-lp-cutoff/${regionSlug(region)}/${tier}`}
              className="text-[#EDE8DC] underline decoration-[#E0C17A]/50 underline-offset-4 hover:decoration-[#E0C17A]"
            >
              TFT {tierLabel} LP cutoff
            </Link>
            .
          </p>
        </section>

        <section className="mt-10">
          <h2 className="text-2xl font-bold text-[#EDE8DC] mb-4 tracking-tight">
            {tierLabel} cutoff FAQ
          </h2>
          <div className="space-y-3">
            {faqItems.map((item) => (
              <details
                key={item.question}
                className="bg-[#12151C] border border-white/10 rounded-xl p-5"
              >
                <summary className="cursor-pointer text-[#EDE8DC] font-semibold">
                  {item.question}
                </summary>
                <p className="mt-2 text-sm text-[#9C978E] leading-relaxed">{item.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <p className="text-center text-[11px] text-[#6E6A63] mt-10">
          Data sourced from the Riot Games League API ·{' '}
          <a
            href={absoluteUrl(`/api/lp-cutoff?region=${region}&tier=${tier}`)}
            className="hover:text-[#9C978E] underline-offset-2 hover:underline"
          >
            JSON API
          </a>
        </p>
      </main>
    </div>
  );
}
