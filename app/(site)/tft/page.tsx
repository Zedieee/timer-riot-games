import type { Metadata } from 'next';
import Link from 'next/link';
import TftLanding from '@/app/components/TftLanding';
import styles from '@/app/components/RankedLanding.module.css';
import { getTftSeasonData } from '@/app/api/lib/getTftSeasonData';
import { shareImage } from '@/lib/seo/site';

export const revalidate = 300; // Revalidar cada 5 minutos

export async function generateMetadata(): Promise<Metadata> {
  const { setNumber, setName, seasonName } = await getTftSeasonData();

  const title = `TFT Set ${setNumber} End Date Timer - ${seasonName}`;
  const image = shareImage(title);

  return {
    title,
    description:
      `Live countdown timer for Teamfight Tactics Set ${setNumber} (${setName}). Track the TFT set schedule so you can plan your climb and rewards.`,
    keywords: [
      'Teamfight Tactics',
      `Teamfight Tactics set ${setNumber}`,
      `TFT set ${setNumber}`,
      `${seasonName}`,
      `${setName}`,
      `tft ${setName.toLowerCase()}`,
      'TFT set end',
      'TFT set end date',
      'TFT ranked timer',
      'when does the TFT set end',
    ],
    openGraph: {
      title: `TFT Set ${setNumber} End Date Timer - ${seasonName}`,
      description:
        `Real-time countdown showing the end date for Teamfight Tactics Set ${setNumber} (${setName}).`,
      type: 'website',
      url: 'https://endofseasontracker.com/tft',
      siteName: 'LoL & TFT Season Timer',
      images: [{ url: image, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description:
        `Track the end date for Teamfight Tactics Set ${setNumber} with our live TFT countdown timer.`,
      images: [image],
    },
    alternates: {
      canonical: 'https://endofseasontracker.com/tft',
    },
  };
}

export default async function TftPage() {
  const set = await getTftSeasonData();

  return (
    <TftLanding path="/tft" set={set} now={new Date().getTime()}>
      <div className={styles.columns}>
        <section className={styles.section}>
          <h2>How this TFT set end date timer works</h2>
          <p>The timer follows the current Teamfight Tactics set schedule. We use Riot announcements to update
            the calendar and label estimated end dates until the next set launch is confirmed.</p>
          <p className="mt-3">The timer switches sets when the next one begins. See the{' '}
            <Link href="/tft-next-set">next set countdown</Link> for rollout details.</p>
        </section>
        <section className={styles.section}>
          <h2>Why track TFT set end dates?</h2>
          <p>Your ranked rewards depend on where you finish the set. Knowing the expected TFT set end date helps
            you plan your last games before the reset.</p>
          <p className="mt-3">Check the <Link href="/tft-lp-cutoff/na/challenger">TFT Challenger LP cutoff</Link> or
            use the <Link href="/tft-decay-calculator">TFT decay calculator</Link> to plan your climb.</p>
          <p className="mt-3">Playing on Summoner&apos;s Rift too? The{' '}
            <Link href="/">LoL season timer</Link> tracks ranked seasons and splits separately.</p>
        </section>
      </div>
    </TftLanding>
  );
}
