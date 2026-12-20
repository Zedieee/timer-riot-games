import type { Metadata } from 'next';
import Link from 'next/link';
import CountdownTimer from '../components/CountdownTimer';
import Navigation from '../components/Navigation';
import AdSense from '../components/AdSense';
import TftJsonLd from '../components/TftJsonLd';
import { getTftSeasonData } from '../api/lib/getTftSeasonData';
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
  const { startDate, endDate, endDateEstimated, seasonName, setName, setNumber } = await getTftSeasonData();

  return (
    <div className="min-h-screen bg-site-canvas flex flex-col">
      <Navigation />
      <TftJsonLd seasonName={setName} startDate={startDate} />

      {/* Left Sidebar Ad - desktop only */}
      <div className="hidden xl:block">
        <div className="fixed left-6 top-1/2 -translate-y-1/2 z-20">
          <AdSense
            adSlot="2056946334"
            style={{ display: 'block', width: 160, height: 600 }}
          />
        </div>
      </div>

      {/* Right Sidebar Ad - desktop only */}
      <div className="hidden xl:block">
        <div className="fixed right-6 top-1/2 -translate-y-1/2 z-20">
          <AdSense
            adSlot="2152315107"
            style={{ display: 'block', width: 160, height: 600 }}
          />
        </div>
      </div>

      <main className="max-w-[1200px] mx-auto px-8 py-16 flex-1" role="main">
        <div className="mb-16 grid items-center gap-10 lg:grid-cols-2 lg:gap-16"><section className="text-left">
          <h1 className="text-2xl md:text-3xl font-extrabold text-site-text tracking-tight mb-2">
            TFT Set End Date Timer
          </h1>
          <p className="text-site-muted max-w-xl text-xs md:text-sm leading-relaxed">
            Real-time countdown for the current Teamfight Tactics ranked set end date, using official Riot Games
            support information to track the upcoming set transition. Rollout timing varies by region.
          </p>
          <p className="text-site-muted mt-2 text-xs md:text-sm">Current set: Set {setNumber} - {seasonName}</p>
        </section>

        {endDateEstimated && (
          <p className="text-sm text-site-muted mb-3">Estimated end date. Riot has yet to confirm the next set launch.</p>
        )}
        <CountdownTimer
          startDate={startDate}
          endDate={endDate}
          seasonName={seasonName}
        />
        </div>

        <section className="mt-6 bg-site-surface border border-site-contrast/10 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-site-text tracking-tight mb-1">
            How this TFT set end date timer works
          </h2>
          <p className="text-site-muted text-sm leading-relaxed">
            Dates for this Teamfight Tactics set end date timer are maintained in a versioned JSON schedule using
            official Riot announcements as source. The app automatically selects the active set by date and switches
            to the next one when the previous set ends.
          </p>
        </section>

        <div className="mt-16 space-y-8">
          <section className="bg-site-surface border border-site-contrast/10 rounded-xl p-10">
            <h2 className="text-3xl font-bold text-site-text mb-5 tracking-tight">Why track TFT set end dates?</h2>
            <p className="text-site-muted leading-relaxed text-[0.9375rem] mb-4">
              Just like in League of Legends, the end of a <strong className="text-site-text font-semibold">Teamfight
              Tactics ranked set</strong> is when all your progress and rewards for that set are locked in. Knowing
              the expected <strong className="text-site-text font-semibold">TFT set end date</strong> lets you plan
              your climb, avoid last‑minute panic, and maximize your chances to hit your goal rank before the reset.
            </p>
            <p className="text-site-muted leading-relaxed text-[0.9375rem]">
              This page focuses specifically on TFT, while the main LoL Season Timer page tracks the League of Legends
              ranked season and its splits. You can freely swap between both timers depending on whether you are
              grinding Summoner&apos;s Rift or composing TFT boards.
            </p>
            <p className="text-site-muted leading-relaxed text-[0.9375rem] mt-4">
              Climbing for the set? See the live{' '}
              <Link href="/tft-lp-cutoff/na/challenger" className="text-site-text underline decoration-site-accent/50 underline-offset-4 hover:decoration-site-accent">
                TFT Challenger LP cutoff
              </Link>
              .
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
