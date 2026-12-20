import type { Metadata } from 'next';
import TftLanding from '@/app/components/TftLanding';
import styles from '@/app/components/RankedLanding.module.css';
import { getTftSeasonData } from '@/app/api/lib/getTftSeasonData';
import { pageMetadata } from '@/lib/seo/site';
import Link from 'next/link';

export const revalidate = 300;

export const metadata: Metadata = pageMetadata({
  path: '/tft-next-set',
  title: 'TFT Next Set Countdown – Time Until the New Set',
  description: 'See when the next Teamfight Tactics set arrives. Live countdown to the current set end date and expectations for the next launch window.',
  keywords: ['tft next set', 'when is the next tft set', 'tft next set countdown', 'tft set timer'],
});

export default async function TftNextSetPage() {
  const set = await getTftSeasonData();

  return (
    <TftLanding path="/tft-next-set" set={set} now={new Date().getTime()}>
      <div className={styles.columns}>
        <section className={styles.section}>
          <h2>What to expect</h2>
          <ul className="space-y-3">
            <li>A soft reset and new placements when the set swaps.</li>
            <li>A new mechanic plus trait and champion roster changes.</li>
            <li>The next TFT set usually arrives shortly after the current set ends.
              Check the official patch notes for rollout timing on your server.</li>
          </ul>
        </section>
        <section className={styles.section}>
          <h2>Helpful links</h2>
          <p>Compare with the <Link href="/tft-set-end">current set end countdown</Link> or swap to
            Summoner&apos;s Rift timers like the <Link href="/lol-season-end">LoL season end</Link> and{' '}
            <Link href="/lol-ranked-reset">ranked reset</Link>.</p>
        </section>
      </div>
    </TftLanding>
  );
}
