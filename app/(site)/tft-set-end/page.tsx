import type { Metadata } from 'next';
import TftLanding from '@/app/components/TftLanding';
import styles from '@/app/components/RankedLanding.module.css';
import { FaqJsonLd } from '@/lib/seo/faq-json-ld';
import { getTftSeasonData } from '@/app/api/lib/getTftSeasonData';
import { shareImage } from '@/lib/seo/site';
import Link from 'next/link';

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const { setNumber, setName, seasonName } = await getTftSeasonData();

  const title = `When Does TFT Set ${setNumber} End? - ${seasonName} Countdown`;
  const image = shareImage(title);

  return {
    title,
    description: `Live TFT set end countdown for Teamfight Tactics Set ${setNumber} (${setName}), with the current schedule for the next set transition.`,
    keywords: [
      `when does tft set ${setNumber} end`,
      `tft set ${setNumber} end date`,
      `${seasonName}`,
      `${setName}`,
      `teamfight tactics set ${setNumber}`,
      'tft set end countdown',
      'tft new set date',
      'tft next set timer',
    ],
    alternates: {
      canonical: 'https://endofseasontracker.com/tft-set-end',
    },
    openGraph: {
      title: `TFT Set ${setNumber} End Countdown - ${seasonName}`,
      description: `Track Teamfight Tactics Set ${setNumber} (${setName}) with a live countdown and FAQ.`,
      url: 'https://endofseasontracker.com/tft-set-end',
      type: 'website',
      images: [{ url: image, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `TFT Set ${setNumber} End Countdown - ${seasonName}`,
      description: `Live countdown for Teamfight Tactics Set ${setNumber} end date.`,
      images: [image],
    },
  };
}

const questions = [
  {
    question: 'Will the next set start immediately?',
    answer:
      'TFT sets usually swap within a couple of days after the end date while the patch rolls out globally. Expect a brief downtime and then placements for the new set.',
  },
  {
    question: 'Do ranks reset for every set?',
    answer:
      'Yes. Each set applies a soft reset to your rank and requires new placement matches. Your previous MMR influences your starting point.',
  },
  {
    question: 'Where can I see League timers?',
    answer: "For Summoner's Rift, use the LoL season end countdown or the ranked reset timer.",
    links: (
      <>For Summoner&apos;s Rift, use the <Link href="/lol-season-end">LoL season end countdown</Link> or the{' '}
        <Link href="/lol-ranked-reset">ranked reset timer</Link>.</>
    ),
  },
];

export default async function TftSetEndPage() {
  const set = await getTftSeasonData();

  return (
    <TftLanding path="/tft-set-end" set={set} now={new Date().getTime()}>
      <FaqJsonLd items={questions} />
      <div className={styles.columns}>
        <section className={styles.section}>
          <h2>Why this matters</h2>
          <ul className="space-y-3">
            <li>Rank rewards lock in when the set ends. Secure your tier before the reset.</li>
            <li>Balance changes and a new mechanic usually arrive with the next set launch.</li>
            <li>For League of Legends countdowns in stream overlays or guides, use the{' '}
              <Link href="/embed/config">embed configurator</Link>.</li>
          </ul>
        </section>
        <section className={styles.section}>
          <h2>FAQ</h2>
          <div className={styles.faq}>
            {questions.map(({ question, answer, links }) => (
              <div key={question}><h3>{question}</h3><p>{links ?? answer}</p></div>
            ))}
          </div>
        </section>
      </div>
    </TftLanding>
  );
}
