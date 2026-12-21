import Image from 'next/image';
import Link from 'next/link';
import { CUTOFF_REGIONS, REGION_LABELS, TIER_LABELS, regionSlug } from '@/lib/cutoff/config';
import type { CutoffHistory } from '@/lib/cutoff/storage';
import { summarizeCutoff } from '@/lib/cutoff/summarize';
import type { RiotRegion } from '@/lib/decay/types';
import type { ApexTier } from '@/lib/riot/apex-cutoff';
import { FaqJsonLd, type FaqItem } from '@/lib/seo/faq-json-ld';
import { absoluteUrl } from '@/lib/seo/site';
import { Stat, Trend } from '../design-system/data-display';
import { Alert, EmptyState } from '../design-system/feedback';
import layout from '../design-system/legacy-layout.module.css';
import LpCutoffChart from './LpCutoffChart';
import LpCutoffSelector from './LpCutoffSelector';
import SideRailAds from './SideRailAds';
import styles from './CutoffTracker.module.css';

function captureTime(iso: string) {
  return new Date(iso).toLocaleString('en-US', {
    timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }) + ' UTC';
}

function updatedAgo(iso: string, now: number) {
  const minutes = Math.max(0, Math.round((now - Date.parse(iso)) / 60000));
  if (minutes < 1) return 'just now';
  const unit = minutes < 60 ? 'minute' : minutes < 1440 ? 'hour' : 'day';
  const count = Math.floor(minutes / (unit === 'minute' ? 1 : unit === 'hour' ? 60 : 1440));
  return `${count} ${unit}${count === 1 ? '' : 's'} ago`;
}

function changeLabel(latest: string, comparison: string | undefined, minimumHours: number) {
  if (!comparison) return minimumHours + '-hour change';
  const minutes = Math.round((Date.parse(latest) - Date.parse(comparison)) / 60000);
  const hours = Math.floor(minutes / 60);
  return minutes % 60 ? `Change in ${hours}h ${minutes % 60}m` : `${hours}-hour change`;
}

export default function CutoffTracker({ game, region, tier, history, buildFaq }: {
  game: 'lol' | 'tft';
  region: RiotRegion;
  tier: ApexTier;
  history: CutoffHistory;
  buildFaq: (region: RiotRegion, tier: ApexTier, target: number | null) => FaqItem[];
}) {
  const tft = game === 'tft';
  const prefix = tft ? 'TFT ' : '';
  const basePath = tft ? '/tft-lp-cutoff' : '/lp-cutoff';
  const otherPath = tft ? '/lp-cutoff' : '/tft-lp-cutoff';
  const otherTier = tier === 'challenger' ? 'grandmaster' : 'challenger';
  const tierLabel = TIER_LABELS[tier];
  const server = regionSlug(region);
  const now = new Date().getTime();
  const { latest, comparison, deltaLp, comparisonHours, series } = summarizeCutoff(history.snapshots, 48);
  const target = latest?.targetLp ?? null;
  const faq = buildFaq(region, tier, target);
  const title = tft ? `How much LP for TFT ${tierLabel} in ${region}?` : `How much LP to reach ${tierLabel} in ${region}?`;

  return (
    <main className={styles.page} data-game={game}>
      <FaqJsonLd items={faq} />
      <SideRailAds />
      <header className={styles.hero}>
        <Image src={tft ? '/tft-arena.webp' : '/design-review/arena.webp'} fill sizes="100vw"
          alt="" loading="eager" className={styles.banner} />
        <div className={layout.container + ' ' + styles.intro}>
          <div>
            <p className={styles.game}>{tft ? 'Teamfight Tactics' : 'League of Legends'} · LP Cutoff Tracker</p>
            <h1>{title}</h1>
            <p>Estimated cutoff and LP target for {REGION_LABELS[region]}. Updated every 30 minutes.</p>
          </div>
          <Image className={styles.emblem} src={`/ranked-emblems/${tier}.png`} width={180} height={180}
            sizes="(max-width: 640px) 80px, 180px" alt="" />
        </div>
      </header>
      <div className={layout.container + ' ' + styles.content}>
        <LpCutoffSelector region={region} tier={tier} basePath={basePath} />
        {latest ? (
          <>
            <section className={styles.summary} aria-label="Latest competitive cutoff">
              <dl className={styles.metrics}>
                <Stat label={target === null ? 'Last recorded reading' : 'Estimated LP cutoff'} emphasis>
                  {latest.cutoffLp} <small>LP</small>
                </Stat>
                <Stat label="Target to beat">
                  {target === null ? <small>Target unavailable until the next cutoff update.</small>
                    : <>{target} <small>LP</small></>}
                </Stat>
                <Stat label={changeLabel(latest.capturedAt, comparison?.capturedAt, comparisonHours)}>
                  {deltaLp === null ? <small>Unavailable</small> : <Trend change={deltaLp} />}
                </Stat>
                <Stat label={prefix + tierLabel + ' players'}>{latest.playerCount.toLocaleString('en-US')}</Stat>
              </dl>
              <div className={styles.capture}>
                <span>Last updated {updatedAgo(latest.capturedAt, now)} · <time dateTime={latest.capturedAt}>{captureTime(latest.capturedAt)}</time></span>
                {comparison && <span>Compared with <time dateTime={comparison.capturedAt}>{captureTime(comparison.capturedAt)}</time></span>}
              </div>
            </section>
            <LpCutoffChart key={game + region + tier} title={`${region} ${prefix}${tierLabel} LP cutoff`} now={now}
              readings={series.map(p => [Date.parse(p.capturedAt), p.cutoffLp, p.targetLp])} />
          </>
        ) : history.status === 'unavailable' ? (
          <Alert title="Cutoff history is temporarily unavailable." tone="error">
            Try again later or choose a different server. No LP estimate is available.
          </Alert>
        ) : (
          <EmptyState title="No cutoff readings yet" description={`Data is syncing for ${region} ${prefix}${tierLabel}. Check back after the next update or select a different server.`} />
        )}

        <section className={styles.related}>
          <h2>Other {tft && 'TFT '}cutoffs</h2>
          <p>Compare with <Link href={`${basePath}/${server}/${otherTier}`}>{region} {prefix}{TIER_LABELS[otherTier]}</Link> or switch server.</p>
          <div className={styles.servers}>
            {CUTOFF_REGIONS.filter(r => r !== region).map(r => (
              <Link key={r} href={`${basePath}/${regionSlug(r)}/${tier}`} prefetch={false}>
                {r} {prefix}{tierLabel}
              </Link>
            ))}
          </div>
          <p>Plan your climb with the <Link href={tft ? '/tft' : '/lol-season-end'}>{tft ? 'TFT set end timer' : 'season end countdown'}</Link> and the{' '}
            <Link href={tft ? '/tft-decay-calculator' : '/lol-decay-calculator'}>{tft ? 'TFT decay calculator' : 'LP decay calculator'}</Link>.
            {' '}For the other ladder, see the <Link href={`${otherPath}/${server}/${tier}`}>{region} {tft ? 'LoL' : 'TFT'} {tierLabel} LP cutoff</Link>.</p>
        </section>

        <section className={styles.faq}>
          <h2>{prefix}{tierLabel} cutoff FAQ</h2>
          {faq.map(item => (
            <details key={item.question}>
              <summary>{item.question}</summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </section>
        <p className={styles.source}>Data sourced from the Riot Games {prefix}League API ·{' '}
          <a href={absoluteUrl(`/api${basePath}?region=${region}&tier=${tier}`)}>JSON API</a>
        </p>
      </div>
    </main>
  );
}
