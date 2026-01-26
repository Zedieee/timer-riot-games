import type { Metadata } from 'next';
import CountdownTimer from '../components/CountdownTimer';
import Navigation from '../components/Navigation';
import AdSense from '../components/AdSense';
import TftJsonLd from '../components/TftJsonLd';
import { getTftSeasonData } from '../api/lib/getTftSeasonData';

export const revalidate = 300; // Revalidar cada 5 minutos

export const metadata: Metadata = {
  title: 'TFT Set End Date Timer - Teamfight Tactics Ranked Countdown',
  description:
    'Live countdown timer for the current Teamfight Tactics ranked set end date. Track exactly when the TFT set ends so you can plan your climb and rewards based on official Riot Games support information.',
  keywords: [
    'Teamfight Tactics',
    'TFT set end',
    'TFT set end date',
    'TFT ranked season end',
    'TFT ranked timer',
    'TFT Lore & Legends',
    'TFT set countdown',
    'when does the TFT set end',
    'TFT set end date timer',
  ],
  openGraph: {
    title: 'TFT Set End Date Timer - TFT Ranked Countdown',
    description:
      'Real-time countdown showing exactly when the current Teamfight Tactics ranked set ends, using official Riot Games support dates.',
    type: 'website',
    url: 'https://endofseasontracker.com/tft',
    siteName: 'LoL & TFT Season Timer',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'TFT Set End Date Timer - Teamfight Tactics Countdown',
    description:
      'Track the exact end date for the current Teamfight Tactics ranked set with our live TFT set countdown timer.',
  },
  alternates: {
    canonical: 'https://endofseasontracker.com/tft',
  },
};

export default async function TftPage() {
  const { startDate, endDate, seasonName } = await getTftSeasonData();

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#000000] to-[#0A0E12] flex flex-col">
      <Navigation />
      <TftJsonLd seasonName={seasonName} startDate={startDate} endDate={endDate} />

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
        <section className="mb-6 text-center">
          <h1 className="text-2xl md:text-3xl font-extrabold text-[#F0E6D2] tracking-tight mb-2">
            TFT Set End Date Timer
          </h1>
          <p className="text-[#A09B8C] max-w-2xl mx-auto text-xs md:text-sm leading-relaxed">
            Real-time countdown for the current Teamfight Tactics ranked set end date, using official Riot Games
            support information so you always know exactly when the TFT set finishes and the next one begins.
          </p>
        </section>

        <CountdownTimer
          startDate={startDate}
          endDate={endDate}
          seasonName={seasonName}
        />

        <section className="mt-6 bg-[#111318] border border-[rgba(200,170,110,0.18)] rounded-xl p-6">
          <h2 className="text-lg font-semibold text-[#F0E6D2] tracking-tight mb-1">
            How this TFT set end date timer works
          </h2>
          <p className="text-[#A09B8C] text-sm leading-relaxed">
            Dates for this Teamfight Tactics set end date timer are sourced from Riot&apos;s official TFT support
            articles (including the Lore &amp; Legends set page) and cached in our backend. When Riot updates the
            schedule for the current TFT set, we refresh the data so your countdown always reflects the latest
            official information.
          </p>
        </section>

        <div className="mt-16 space-y-8">
          <section className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-10">
            <h2 className="text-3xl font-bold text-[#F0E6D2] mb-5 tracking-tight">Why track TFT set end dates?</h2>
            <p className="text-[#A09B8C] leading-relaxed text-[0.9375rem] mb-4">
              Just like in League of Legends, the end of a <strong className="text-[#F0E6D2] font-semibold">Teamfight
              Tactics ranked set</strong> is when all your progress and rewards for that set are locked in. Knowing
              the exact <strong className="text-[#F0E6D2] font-semibold">TFT set end date</strong> lets you plan
              your climb, avoid last‑minute panic, and maximize your chances to hit your goal rank before the reset.
            </p>
            <p className="text-[#A09B8C] leading-relaxed text-[0.9375rem]">
              This page focuses specifically on TFT, while the main LoL Season Timer page tracks the League of Legends
              ranked season and its splits. You can freely swap between both timers depending on whether you are
              grinding Summoner&apos;s Rift or composing TFT boards.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
