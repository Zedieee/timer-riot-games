import type { Metadata } from 'next';
import CountdownTimer from '../components/CountdownTimer';
import Navigation from '../components/Navigation';
import AdSense from '../components/AdSense';
import TftJsonLd from '../components/TftJsonLd';
import { FaqJsonLd } from '@/lib/seo/faq-json-ld';
import { getTftSeasonData } from '../api/lib/getTftSeasonData';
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

export default async function TftSetEndPage() {
  const { startDate, endDate, endDateEstimated, seasonName, setName, setNumber } = await getTftSeasonData();
  const endLabel = new Date(endDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'America/Los_Angeles' });
  const lastUpdatedLabel = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  return (
    <div className="min-h-screen bg-site-canvas flex flex-col">
      <Navigation />
      <TftJsonLd seasonName={setName} startDate={startDate} />
      <FaqJsonLd
        items={[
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
            answer:
              "For Summoner's Rift, use the LoL season end countdown or the ranked reset timer.",
          },
        ]}
      />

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

      <main className="max-w-[1200px] mx-auto px-8 py-16 flex-1" role="main">
        <div className="mb-16 grid items-center gap-10 lg:grid-cols-2 lg:gap-16"><section className="text-left">
          <h1 className="text-3xl md:text-4xl font-extrabold text-site-text tracking-tight mb-3">When does the current TFT set end?</h1>
          <p className="text-site-muted max-w-3xl mx-auto text-sm md:text-base leading-relaxed">The current Teamfight Tactics set (Set {setNumber}: {setName}) {endDateEstimated ? 'is estimated to end on' : 'is scheduled to end on'} <strong className="text-site-text font-semibold">{endLabel}</strong>. Check the official patch notes for rollout timing on your server.</p>
        </section>

        <CountdownTimer startDate={startDate} endDate={endDate} seasonName={seasonName} />
        </div>

        <section className="mt-8 bg-site-surface border border-site-contrast/10 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-site-text tracking-tight mb-2">Why this matters</h2>
          <ul className="space-y-3 text-sm text-site-muted">
            <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.55em] before:w-1 before:h-1 before:bg-site-dim before:rounded-full">Rank rewards lock in when the set ends—secure your tier before the reset.</li>
            <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.55em] before:w-1 before:h-1 before:bg-site-dim before:rounded-full">Balance changes and a new mechanic usually arrive with the next set launch.</li>
            <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.55em] before:w-1 before:h-1 before:bg-site-dim before:rounded-full">Use the timer in your stream overlays or guides—check the <Link href="/embed/config" className="text-site-text underline decoration-site-accent/50 underline-offset-4 hover:decoration-site-accent">embed configurator</Link>.</li>
          </ul>
        </section>

        <section className="mt-10 bg-site-surface border border-site-contrast/10 rounded-xl p-8">
          <h2 className="text-2xl font-bold text-site-text mb-4 tracking-tight">FAQ</h2>
          <div className="space-y-5">
            <div>
              <h3 className="text-base font-semibold text-site-text mb-2">Will the next set start immediately?</h3>
              <p className="text-site-muted text-[0.95rem] leading-relaxed">TFT sets usually swap within a couple of days after the end date while the patch rolls out globally. Expect a brief downtime and then placements for the new set.</p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-site-text mb-2">Do ranks reset for every set?</h3>
              <p className="text-site-muted text-[0.95rem] leading-relaxed">Yes. Each set applies a soft reset to your rank and requires new placement matches. Your previous MMR influences your starting point.</p>
            </div>
            <div>
              <h3 className="text-base font-semibold text-site-text mb-2">Where can I see League timers?</h3>
              <p className="text-site-muted text-[0.95rem] leading-relaxed">For Summoner&apos;s Rift, use the <Link href="/lol-season-end" className="text-site-text underline decoration-site-accent/50 underline-offset-4 hover:decoration-site-accent">LoL season end countdown</Link> or the <Link href="/lol-ranked-reset" className="text-site-text underline decoration-site-accent/50 underline-offset-4 hover:decoration-site-accent">ranked reset timer</Link>.</p>
            </div>
          </div>
        </section>

        <p className="text-center text-[11px] text-site-dim mt-10">Last updated: {lastUpdatedLabel}</p>
      </main>
    </div>
  );
}
