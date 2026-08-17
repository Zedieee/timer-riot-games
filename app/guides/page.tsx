import Link from 'next/link';
import Navigation from '../components/Navigation';
import SupportButton from '../components/SupportButton';
import AdSense from '../components/AdSense';
import { pageMetadata } from '@/lib/seo/site';

export const metadata = pageMetadata({
  title: 'LoL Ranked Season Planning Guide',
  description:
    'In-depth guide on how to use LoL Season Timer and ranked calculators to plan your League of Legends season, set realistic goals, and avoid last-minute stress before season end.',
  path: '/guides',
});

export default function GuidesPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#000000] to-[#0A0E12]">
      <Navigation />

      <main className="max-w-4xl mx-auto px-6 sm:px-8 py-16">
        <h1 className="text-3xl sm:text-4xl font-bold text-[#F0E6D2] mb-8 tracking-tight">
          Complete Ranked Season Planning Guide
        </h1>
        <p className="text-[#A09B8C] text-[0.95rem] leading-relaxed mb-10">
          This guide is written for League of Legends players who want to use{' '}
          LoL Season Timer and the ranked calculators to build a realistic, healthy
          plan to reach their target rank before the season ends. Instead of
          generic advice, this walkthrough focuses on practical steps using the
          tools available on this site.
        </p>

        {/* In-content Ad - Guides */}
        <div className="my-8 flex justify-center">
          <AdSense
            adSlot="2056946334"
            style={{ display: 'block', width: '100%', maxWidth: 728, minHeight: 90 }}
          />
        </div>

        <div className="space-y-10">
          <section className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-8">
            <h2 className="text-2xl font-bold text-[#F0E6D2] mb-4 tracking-tight">
              1. Start With an Honest Baseline
            </h2>
            <p className="text-[#A09B8C] text-[0.95rem] leading-relaxed mb-4">
              Before you open any calculator, you need a realistic picture of
              where you are right now. Open your League client or a stats site
              like OP.GG, U.GG, or Mobalytics and write down:
            </p>
            <ul className="text-[#A09B8C] text-[0.95rem] leading-relaxed space-y-2 pl-6 list-disc">
              <li>Your current rank and division (for example, Silver I)</li>
              <li>Your current LP in that division</li>
              <li>Your recent ranked winrate (last 20–50 games)</li>
              <li>How many days you can realistically play before season end</li>
            </ul>
            <p className="text-[#A09B8C] text-[0.95rem] leading-relaxed mt-4">
              The goal is not to impress anyone. If your recent winrate is 48%,
              use 48%, not 55%. All the math and planning you do later depends on
              these inputs being honest.
            </p>
          </section>

          <section className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-8">
            <h2 className="text-2xl font-bold text-[#F0E6D2] mb-4 tracking-tight">
              2. Use the Rank Climb Calculator for Precise Planning
            </h2>
            <p className="text-[#A09B8C] text-[0.95rem] leading-relaxed mb-4">
              The{' '}
              <span className="text-[#C8AA6E] font-semibold">
                Rank Climb Calculator
              </span>{' '}
              is designed for players who want a detailed breakdown of what it
              takes to go from their current LP to a specific target rank before
              the season ends.
            </p>
            <p className="text-[#A09B8C] text-[0.95rem] leading-relaxed mb-3">
              On the calculator page, fill in:
            </p>
            <ul className="text-[#A09B8C] text-[0.95rem] leading-relaxed space-y-2 pl-6 list-disc mb-4">
              <li>
                <span className="font-semibold text-[#F0E6D2]">Current Rank</span> –
                match this to your exact in‑client rank
              </li>
              <li>
                <span className="font-semibold text-[#F0E6D2]">Current LP</span> –
                drag the slider or type the exact number
              </li>
              <li>
                <span className="font-semibold text-[#F0E6D2]">Target Rank</span> –
                the rank you would be satisfied reaching this season
              </li>
              <li>
                <span className="font-semibold text-[#F0E6D2]">Winrate</span> – your
                realistic recent winrate
              </li>
              <li>
                <span className="font-semibold text-[#F0E6D2]">Days Remaining</span>{' '}
                – copy this directly from the main season countdown on the home
                page
              </li>
            </ul>
            <p className="text-[#A09B8C] text-[0.95rem] leading-relaxed">
              As you adjust these values, the calculator updates automatically.
              Pay special attention to the{' '}
              <span className="font-semibold text-[#F0E6D2]">
                Success Probability
              </span>{' '}
              and the{' '}
              <span className="font-semibold text-[#F0E6D2]">
                required games and hours per day
              </span>
              . If the tool tells you that you need 9 hours of ranked per day,
              that is not a motivation problem; it is a planning problem. In that
              case, you should either lower your target rank or extend your time
              horizon to the next split or season.
            </p>
          </section>

          <section className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-8">
            <h2 className="text-2xl font-bold text-[#F0E6D2] mb-4 tracking-tight">
              3. Turn Numbers Into a Weekly Schedule
            </h2>
            <p className="text-[#A09B8C] text-[0.95rem] leading-relaxed mb-4">
              Once you know approximately how many games and hours you need, the
              next step is to convert those numbers into a weekly routine you can
              actually follow.
            </p>
            <p className="text-[#A09B8C] text-[0.95rem] leading-relaxed mb-3">
              A healthy end‑of‑season schedule usually has these properties:
            </p>
            <ul className="text-[#A09B8C] text-[0.95rem] leading-relaxed space-y-2 pl-6 list-disc mb-4">
              <li>No more than 3–4 hours of ranked per day on average</li>
              <li>At least one full day off per week to reset mentally</li>
              <li>
                Clear start and end times so you are not “just queuing one more”
                at 3 AM
              </li>
            </ul>
            <p className="text-[#A09B8C] text-[0.95rem] leading-relaxed">
              Use the{' '}
              <Link href="/tools/rank-calculator" className="text-[#C8AA6E] font-semibold hover:underline">
                Rank Climb Calculator
              </Link>{' '}
              to estimate how many games it would take to go from Gold IV to
              Platinum IV with your current winrate, then decide how to distribute
              those games across the remaining weeks. Combine that with the
              countdown on the home page to avoid stacking all the pressure into
              the last days of the season.
            </p>
          </section>

          <section className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-8">
            <h2 className="text-2xl font-bold text-[#F0E6D2] mb-4 tracking-tight">
              4. Align Your Champion Pool With the Timer
            </h2>
            <p className="text-[#A09B8C] text-[0.95rem] leading-relaxed mb-4">
              The closer you get to season end, the less sense it makes to spam
              new champions or off‑roles. Your remaining time is limited, and the
              season countdown on the homepage is a constant reminder of that.
              Use it as a constraint to simplify your decisions instead of a
              source of stress.
            </p>
            <ul className="text-[#A09B8C] text-[0.95rem] leading-relaxed space-y-2 pl-6 list-disc mb-4">
              <li>Lock in 2–3 main champions for your primary role</li>
              <li>Have 1–2 reliable backups for bad drafts or bans</li>
              <li>
                Avoid learning entirely new champions once there are only a few
                weeks left
              </li>
            </ul>
            <p className="text-[#A09B8C] text-[0.95rem] leading-relaxed">
              When the timer says you have 20 days left, you do not want to
              spend 10 of them learning basic mechanics on a new pick. Stable
              comfort champions plus a clear time budget usually outperform
              constant champ‑swapping, especially for players below Master.
            </p>
          </section>

          <section className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-8">
            <h2 className="text-2xl font-bold text-[#F0E6D2] mb-4 tracking-tight">
              5. Use the Timer as a Tilt Management Tool
            </h2>
            <p className="text-[#A09B8C] text-[0.95rem] leading-relaxed mb-4">
              Ironically, many players tilt the hardest when they look at the
              season end date and feel "behind schedule". Instead of using the
              countdown as a source of panic, treat it as a guardrail.
            </p>
            <p className="text-[#A09B8C] text-[0.95rem] leading-relaxed mb-3">
              A few practical ideas:
            </p>
            <ul className="text-[#A09B8C] text-[0.95rem] leading-relaxed space-y-2 pl-6 list-disc mb-4">
              <li>
                Decide in advance how many games you will play on a given day
                (for example, 5) and stop when you reach that number, win or
                lose.
              </li>
              <li>
                After two consecutive losses, alt‑tab, check the timer, and take
                a 10–15 minute break.
              </li>
              <li>
                Use the days remaining as a reminder that playing while tilted is
                the fastest way to waste your limited time.
              </li>
            </ul>
            <p className="text-[#A09B8C] text-[0.95rem] leading-relaxed">
              Competitive players think in terms of long‑term EV (expected
              value). Protecting your mental state for the next 50–100 games is
              more important than forcing one extra desperate session when you
              are clearly not playing your best.
            </p>
          </section>

          <section className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-8">
            <h2 className="text-2xl font-bold text-[#F0E6D2] mb-4 tracking-tight">
              6. End‑of‑Season Checklist
            </h2>
            <p className="text-[#A09B8C] text-[0.95rem] leading-relaxed mb-4">
              As the countdown approaches zero, use a simple checklist to make
              sure you get the most value out of your grind:
            </p>
            <ul className="text-[#A09B8C] text-[0.95rem] leading-relaxed space-y-2 pl-6 list-disc mb-4">
              <li>
                Confirm your{' '}
                <span className="font-semibold text-[#F0E6D2]">
                  highest rank of the season
                </span>{' '}
                is the one you want for rewards
              </li>
              <li>
                Check that your{' '}
                <span className="font-semibold text-[#F0E6D2]">Honor level</span>{' '}
                is at least 2 so you stay eligible
              </li>
              <li>
                Avoid queueing when there are less than 30–45 minutes before the
                official cutoff for your server
              </li>
              <li>
                Use the last days for focused, high‑quality games instead of
                desperate spam
              </li>
            </ul>
            <p className="text-[#A09B8C] text-[0.95rem] leading-relaxed">
              LoL Season Timer and the ranked tools are there to reduce guesswork
              and anxiety. When you combine them with realistic expectations,
              healthy routines, and a consistent champion pool, you give yourself
              the best possible chance to finish the season at a rank you are
              genuinely proud of.
            </p>
          </section>
        </div>
      </main>

      <footer className="text-center py-8 text-[#5B5A56] text-xs border-t border-[rgba(200,170,110,0.12)] mt-16">
        <div className="mb-4">
          <SupportButton />
        </div>
        <p>© {new Date().getFullYear()} LoL Season Timer</p>
      </footer>
    </div>
  );
}
