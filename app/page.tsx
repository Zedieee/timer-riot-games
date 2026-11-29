import type { Metadata } from 'next';
import CountdownTimer from './components/CountdownTimer';
import Navigation from './components/Navigation';
import JsonLd from './components/JsonLd';
import NewsletterSignup from './components/NewsletterSignup';
import AdSense from './components/AdSense';
import StripeBuyButton from './components/StripeBuyButton';
import { getSeasonData } from './api/lib/getSeasonData';
import Link from 'next/link';
import { fetchSanity } from '@/lib/sanity/client';
import { featuredArticlesQuery, type SanityArticleListItem } from '@/lib/sanity/queries';
import { isSanityConfigured } from '@/sanity/env';
import {
  buildSeasonEndMetadata,
  formatSeasonEndLabel,
  getSeasonYear,
} from '@/lib/seo/season-landing';

export async function generateMetadata(): Promise<Metadata> {
  const { endDate } = await getSeasonData();
  const endLabel = formatSeasonEndLabel(endDate);
  const year = getSeasonYear(endDate);

  return buildSeasonEndMetadata({
    path: '/',
    title: `When Does LoL Season End? Live Countdown (${year}) – ${endLabel}`,
    description: `When does the League of Legends ranked season end? Live countdown to ${endLabel} with split timers, ranked reset timing, regional pages (NA, EUW, LAN), and reward FAQs.`,
    keywords: [
      'when does lol season end',
      'lol season end countdown',
      'league of legends ranked reset',
      `lol season ${year} end date`,
      'lol ranked reset timer',
      'lol split end',
    ],
    ogTitle: `LoL Season End Countdown (${year}) – Exact Reset Timer`,
  });
}

export const revalidate = 300; // Revalidar cada 5 minutos

interface FeaturedNewsArticle {
  id: string;
  title: string;
  summary: string;
  category: 'riot' | 'esports' | 'streamers' | 'patches';
  date: string;
  slug: string;
  image_url?: string;
}

async function getFeaturedNews(): Promise<FeaturedNewsArticle[]> {
  try {
    if (!isSanityConfigured()) {
      return [];
    }

    const articles = await fetchSanity<SanityArticleListItem[]>(featuredArticlesQuery);

    return (articles || []).map((article) => ({
      id: article._id,
      title: article.title,
      summary: article.excerpt,
      category: article.category,
      date: article.publishedAt,
      slug: article.slug,
      image_url: article.heroImage?.url,
    }));
  } catch (error) {
    console.error('Unexpected error fetching featured news:', error);
    return [];
  }
}

export default async function Home() {
  const { startDate, endDate, seasonName, splits } = await getSeasonData();
  const featuredNews = await getFeaturedNews();
  const formattedEndDate = new Date(endDate).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const formattedStartDate = new Date(startDate).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const lastUpdatedLabel = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  return (
    <div className="flex min-h-screen flex-col bg-[#090B10]">
      <JsonLd seasonName={seasonName} startDate={startDate} endDate={endDate} splits={splits} />
      <Navigation />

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

      {/* Contenido principal */}
      <main className="mx-auto w-full max-w-[1100px] flex-1 px-6 py-12 sm:px-8 lg:py-16" role="main">
        <section className="grid items-center gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
          <div>
            <p className="mb-4 text-sm text-[#6E6A63]">Live ranked reset tracker</p>
            <h1 className="max-w-[14ch] text-4xl font-semibold leading-[1.05] tracking-tight text-[#EDE8DC] sm:text-5xl">
              When does the League of Legends ranked season end?
            </h1>
            <p className="mt-5 max-w-[42ch] text-sm leading-relaxed text-[#9C978E]">
              This timer tracks the full ranked season plus every split/act announced by Riot for this year.
              Use the split bar below the timer to focus the countdown on a specific split, or keep it on the full season to see exactly when all ranked rewards lock in.
            </p>
            <div className="mt-6 flex flex-wrap gap-x-4 gap-y-2 text-sm text-[#9C978E]">
              <Link href="/lol-season-end" className="underline decoration-white/20 underline-offset-4 hover:text-[#EDE8DC] hover:decoration-[#E0C17A]">LoL season end</Link>
              <Link href="/lol-ranked-reset" className="underline decoration-white/20 underline-offset-4 hover:text-[#EDE8DC] hover:decoration-[#E0C17A]">Ranked reset time</Link>
              <Link href="/lol-split-end" className="underline decoration-white/20 underline-offset-4 hover:text-[#EDE8DC] hover:decoration-[#E0C17A]">Split end countdown</Link>
              <Link href="/tft-set-end" className="underline decoration-white/20 underline-offset-4 hover:text-[#EDE8DC] hover:decoration-[#E0C17A]">TFT set end</Link>
              <Link href="/lp-cutoff/na/challenger" className="underline decoration-white/20 underline-offset-4 hover:text-[#EDE8DC] hover:decoration-[#E0C17A]">LP cutoff</Link>
            </div>
          </div>

          <CountdownTimer
            startDate={startDate}
            endDate={endDate}
            seasonName={seasonName}
            splits={splits}
          />
        </section>
        
        {/* Content Sections - VISIBLE */}
        <div className="mt-8">
          {/* Newsletter Signup */}
          <NewsletterSignup />

          <section className="border-t border-white/10 py-12">
            <h2 className="text-2xl font-semibold text-[#EDE8DC] mb-5 tracking-tight">When does the LoL season end?</h2>
            <p className="text-[#9C978E] leading-relaxed text-[0.9375rem] mb-4">
              The current League of Legends ranked season is scheduled to end on <strong className="text-[#EDE8DC] font-semibold">{formattedEndDate}</strong>. The live countdown above shows exactly how much time is left before the ranked reset and end-of-season rewards lock in. Dates are aligned across NA, EUW, EUNE, KR, LAN, LAS, BR, OCE, JP and other Riot regions.
            </p>
            <p className="text-[#9C978E] leading-relaxed text-[0.9375rem]">
              Each ranked split inside the season has its own mini-reset for split rewards. Use the split selector on the timer to focus on a specific split, or open the dedicated countdowns for <Link href="/lol-split-end" className="text-[#EDE8DC] underline decoration-[#E0C17A]/40 underline-offset-4 hover:decoration-[#E0C17A]">LoL split end dates</Link> and the <Link href="/lol-ranked-reset" className="text-[#EDE8DC] underline decoration-[#E0C17A]/40 underline-offset-4 hover:decoration-[#E0C17A]">ranked reset timer</Link>.
            </p>
          </section>

          <section className="border-t border-white/10 py-12">
            <h2 className="text-2xl font-semibold text-[#EDE8DC] mb-5 tracking-tight">What happens when the season ends?</h2>
            <ul className="space-y-3 text-[#9C978E] text-[0.9375rem]">
              <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-[#6E6A63] before:rounded-full">Ranks soft reset for the next season; your placement matches use hidden MMR from the previous split.</li>
              <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-[#6E6A63] before:rounded-full">End-of-season rewards are calculated based on your peak rank with Honor Level 2+ requirements.</li>
              <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-[#6E6A63] before:rounded-full">Preseason begins with major balance changes; your ladder position no longer grants additional season rewards.</li>
            </ul>
          </section>

          <section className="border-t border-white/10 py-12">
            <h2 className="text-2xl font-semibold text-[#EDE8DC] mb-5 tracking-tight">What rewards do players get?</h2>
            <div className="space-y-4 text-[#9C978E] text-[0.9375rem]">
              <p>Reach <strong className="text-[#EDE8DC] font-semibold">Gold</strong> or higher in Solo/Duo or Flex to secure the Victorious skin, loading-screen border, profile icon, and Ranked Armor upgrades. Rewards are granted per queue, so climbing both ladders doubles your haul.</p>
              <p>Split rewards refresh every split: you earn Hextech chests, keys, and emotes as you complete milestones. These do not require a specific rank—just games played with Honor Level 2+.</p>
              <p>Want to maximize rewards before the reset? Use the <Link href="/rank-rush" className="text-[#EDE8DC] underline decoration-[#E0C17A]/40 underline-offset-4 hover:decoration-[#E0C17A]">Rank Rush</Link> guide for last-minute climb plans.</p>
            </div>
          </section>

          <section className="border-t border-white/10 py-12">
            <h2 className="text-2xl font-semibold text-[#EDE8DC] mb-5 tracking-tight">Dedicated countdown pages</h2>
            <div className="grid md:grid-cols-2 gap-4 text-sm text-[#9C978E]">
              <Link href="/lol-season-end" className="group rounded-2xl border border-white/10 bg-[#12151C] p-4 transition-colors hover:border-[#E0C17A]/40">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-[#EDE8DC] font-semibold">LoL season end</span>
                  <span className="text-[11px] text-[#6E6A63]">Global</span>
                </div>
                <p>Full ranked season countdown with split selector.</p>
              </Link>
              <Link href="/lol-ranked-reset" className="group rounded-2xl border border-white/10 bg-[#12151C] p-4 transition-colors hover:border-[#E0C17A]/40">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-[#EDE8DC] font-semibold">LoL ranked reset</span>
                  <span className="text-[11px] text-[#6E6A63]">Full reset</span>
                </div>
                <p>Exact reset timer plus FAQ on rewards.</p>
              </Link>
              <Link href="/lol-split-end" className="group rounded-2xl border border-white/10 bg-[#12151C] p-4 transition-colors hover:border-[#E0C17A]/40">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-[#EDE8DC] font-semibold">LoL split end</span>
                  <span className="text-[11px] text-[#6E6A63]">Splits</span>
                </div>
                <p>Active split countdown with Split 1/2/3 pages.</p>
              </Link>
              <Link href="/tft-set-end" className="group rounded-2xl border border-white/10 bg-[#12151C] p-4 transition-colors hover:border-[#E0C17A]/40">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-[#EDE8DC] font-semibold">TFT set end</span>
                  <span className="text-[11px] text-[#6E6A63]">TFT</span>
                </div>
                <p>Teamfight Tactics set end timer and next-set window.</p>
              </Link>
              <Link href="/rank-rush" className="group rounded-2xl border border-white/10 bg-[#12151C] p-4 transition-colors hover:border-[#E0C17A]/40">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-[#EDE8DC] font-semibold">Rank Rush</span>
                  <span className="text-[11px] text-[#6E6A63]">Guide</span>
                </div>
                <p>Shareable last-week checklist with countdown.</p>
              </Link>
              <Link href="/lol-season-end-na" className="group rounded-2xl border border-white/10 bg-[#12151C] p-4 transition-colors hover:border-[#E0C17A]/40">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-[#EDE8DC] font-semibold">Region timers</span>
                  <span className="text-[11px] text-[#6E6A63]">NA • EUW • LAN</span>
                </div>
                <p>Region-specific countdowns for NA, EUW, and LAN.</p>
              </Link>
              <Link href="/lp-cutoff/na/challenger" className="group rounded-2xl border border-white/10 bg-[#12151C] p-4 transition-colors hover:border-[#E0C17A]/40">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-[#EDE8DC] font-semibold">LP cutoff tracker</span>
                  <span className="text-[11px] text-[#6E6A63]">Challenger & GM</span>
                </div>
                <p>Live Challenger and Grandmaster LP cutoff for every server.</p>
              </Link>
            </div>
          </section>

          <section className="border-t border-white/10 py-12">
            <h2 className="text-2xl font-semibold text-[#EDE8DC] mb-5 tracking-tight">What is LoL Season Timer?</h2>
            <p className="text-[#9C978E] leading-relaxed text-[0.9375rem] mb-4">
              League of Legends Season Timer is your definitive real-time countdown tracker for the current ranked season end date. Every year, millions of players worldwide compete in League of Legends ranked matches to climb the ladder and earn prestigious end-of-season rewards. However, many players lose track of when the season actually ends, missing their chance to reach their desired rank or claim their hard-earned rewards.
            </p>
            <p className="text-[#9C978E] leading-relaxed text-[0.9375rem] mb-4">
              Our timer provides precise, second-by-second tracking of the remaining time in the current season. Unlike static date announcements that require you to calculate the time yourself, our countdown automatically updates and accounts for all time zones, ensuring you always know exactly how much time you have left to achieve your ranked goals. Whether you're pushing for Gold to get that Victorious skin, grinding to Diamond for bragging rights, or making a final push to Challenger, knowing exactly when the season ends is crucial for planning your ranked journey.
            </p>
            <p className="text-[#9C978E] leading-relaxed text-[0.9375rem] mb-4">
              The tool also shows your season progress as a percentage, helping you visualize how much of the season has passed and how much time remains. This is particularly useful for players who set time-based goals or want to pace their ranked climb throughout the season. With over 180 million monthly players globally, League of Legends remains one of the world's most competitive games, and missing the season deadline means waiting months for another chance at ranked rewards.
            </p>
            <p className="text-[#9C978E] leading-relaxed text-[0.9375rem]">
              Beyond the main timer, LoL Season Timer offers curated League of Legends news, free ranked calculators on the <Link href="/tools" className="text-[#EDE8DC] underline decoration-[#E0C17A]/40 underline-offset-4 hover:decoration-[#E0C17A]">Tools</Link> page, an embeddable countdown for streams and websites, and email reminders before the season ends. We are also planning future countdowns for Teamfight Tactics, Valorant ranked acts and upcoming Riot titles like 2XKO.
            </p>
          </section>

          {featuredNews.length > 0 && (
            <section className="border-t border-white/10 py-12">
              <div className="flex items-center justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-2xl font-semibold text-[#EDE8DC] tracking-tight">Featured LoL News</h2>
                  <p className="text-[#9C978E] text-sm mt-1">
                    Hand-picked recent articles from our news section, focusing on updates that matter for ranked players.
                  </p>
                </div>
                <Link
                  href="/news"
                  className="hidden text-sm text-[#EDE8DC] underline decoration-white/20 underline-offset-4 hover:decoration-[#E0C17A] sm:inline-flex"
                >
                  View all news →
                </Link>
              </div>

              <div className="grid gap-6 md:grid-cols-3">
                {featuredNews.map((article) => {
                  const dateLabel = new Date(article.date).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  });

                  const summaryShort = article.summary.length > 180
                    ? article.summary.slice(0, 177) + '...'
                    : article.summary;

                  return (
                    <Link
                      key={article.id}
                      href={`/news/${article.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#12151C] transition-colors hover:border-[#E0C17A]/40"
                    >
                      <div className="p-5 flex flex-col flex-1">
                        <div className="mb-2 flex items-center justify-between gap-3 text-xs text-[#6E6A63]">
                          <span>
                            {article.category}
                          </span>
                          <span>{dateLabel}</span>
                        </div>
                        <h3 className="mb-2 text-lg font-semibold text-[#EDE8DC]">
                          {article.title}
                        </h3>
                        <p className="text-[#9C978E] text-sm leading-relaxed mb-3 flex-1">
                          {summaryShort}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>

              <div className="mt-6 text-center sm:hidden">
                <Link
                  href="/news"
                  className="inline-flex text-sm text-[#EDE8DC] underline decoration-white/20 underline-offset-4 hover:decoration-[#E0C17A]"
                >
                  View all news →
                </Link>
              </div>
            </section>
          )}

          <div className="grid md:grid-cols-2 gap-8">
            <section className="border-t border-white/10 py-12">
              <h3 className="text-xl font-bold text-[#EDE8DC] mb-4 tracking-tight">Current Season: {seasonName}</h3>
              <p className="text-[#9C978E] leading-relaxed text-[0.9375rem] mb-4">
                The current League of Legends ranked season is active and our timer tracks the exact time remaining until it concludes. Season dates are confirmed by Riot Games and apply to all major regions including North America (NA), Europe West (EUW), Europe Nordic & East (EUNE), Korea (KR), China (CN), and other regional servers worldwide.
              </p>
              <p className="text-[#9C978E] leading-relaxed text-[0.9375rem]">
                While the season end date is consistent across regions, exact timing may vary by a few hours due to timezone differences. Riot typically ends seasons late at night PST for NA servers, which translates to different local times for other regions. It's crucial to check your specific server's exact cutoff time to avoid last-minute disappointments.
              </p>
            </section>

            <section className="border-t border-white/10 py-12">
              <h3 className="text-xl font-bold text-[#EDE8DC] mb-4 tracking-tight">Why Season End Matters</h3>
              <p className="text-[#9C978E] leading-relaxed text-[0.9375rem] mb-4">
                The season end date is one of the most important events in the League of Legends calendar for competitive players. It determines your final ranked standing and the rewards you'll receive based on your peak rank during the season.
              </p>
              <ul className="space-y-3">
                <li className="text-[#9C978E] text-[0.9375rem] pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-[#6E6A63] before:rounded-full">Ranked rewards distribution including exclusive Victorious skins</li>
                <li className="text-[#9C978E] text-[0.9375rem] pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-[#6E6A63] before:rounded-full">Final deadline to climb ranks and achieve personal goals</li>
                <li className="text-[#9C978E] text-[0.9375rem] pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-[#6E6A63] before:rounded-full">Season-end ranked borders and profile icons</li>
                <li className="text-[#9C978E] text-[0.9375rem] pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-[#6E6A63] before:rounded-full">Rank soft resets for new season placement matches</li>
                <li className="text-[#9C978E] text-[0.9375rem] pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-[#6E6A63] before:rounded-full">Major preseason gameplay updates and meta shifts</li>
              </ul>
            </section>
          </div>

          <section className="border-t border-white/10 py-12">
            <h2 className="text-2xl font-semibold text-[#EDE8DC] mb-6 tracking-tight">Understanding LoL Ranked Seasons</h2>
            <div className="space-y-6">
              <div>
                <h4 className="text-lg font-semibold text-[#EDE8DC] mb-3">What Are Ranked Seasons?</h4>
                <p className="text-[#9C978E] leading-relaxed text-[0.9375rem]">
                  League of Legends operates on a seasonal ranking system where players compete over approximately 10-12 months to achieve the highest possible rank. Each season features its own meta, balance changes, new champions, and unique rewards. The ranked ladder consists of nine tiers: Iron, Bronze, Silver, Gold, Platinum, Emerald, Diamond, Master, Grandmaster, and Challenger. Most tiers have four divisions (IV through I), while Master and above have no divisions.
                </p>
              </div>
              <div>
                <h4 className="text-lg font-semibold text-[#EDE8DC] mb-3">Season Rewards Explained</h4>
                <p className="text-[#9C978E] leading-relaxed text-[0.9375rem]">
                  Players who reach Gold rank or higher by the season's end receive exclusive Victorious skins, which are never available again after the season concludes. Additionally, you earn a special loading screen border that displays your achievement to other players, ranked profile icons, and Ranked Armor cosmetics. The rewards are based on your highest rank achieved during the season, not your ending rank, so even if you drop from Gold to Silver, you'll still receive Gold rewards. However, you must maintain Honor Level 2 or higher to be eligible for end-of-season rewards.
                </p>
              </div>
              <div>
                <h4 className="text-lg font-semibold text-[#EDE8DC] mb-3">How Splits and Acts Work</h4>
                <p className="text-[#9C978E] leading-relaxed text-[0.9375rem] mb-3">
                  Modern ranked seasons in League of Legends are broken into smaller segments, often called splits or acts. Each split has its own start and end date, with milestone rewards you earn as you keep playing ranked. When a split ends, your rank carries over into the next segment, but the progress bar for split rewards is reset.
                </p>
                <p className="text-[#9C978E] leading-relaxed text-[0.9375rem]">
                  This site tracks every official split/act for the current season. The progress bar under the main timer is divided into sections for each split, and you can click a split name to see a dedicated countdown for that part of the season. That way you always know both how long is left in the full season and how much time remains to finish your current split rewards.
                </p>
              </div>
              <div>
                <h4 className="text-lg font-semibold text-[#EDE8DC] mb-3">Preseason Period</h4>
                <p className="text-[#9C978E] leading-relaxed text-[0.9375rem]">
                  After the ranked season ends, League of Legends enters a preseason period lasting approximately 2-3 months. During preseason, ranked play continues but your rank doesn't carry the same weight since rewards have already been distributed. Riot Games uses this time to test major gameplay changes, item reworks, map adjustments, and other significant updates that will shape the upcoming season's meta. Your preseason rank affects your placement matches for the next season, so maintaining a decent MMR (Matchmaking Rating) during this period can give you a better starting point.
                </p>
              </div>
            </div>
          </section>

          <section className="border-t border-white/10 py-12">
            <h2 className="text-2xl font-semibold text-[#EDE8DC] mb-6 tracking-tight">Ranked Climbing Strategies</h2>
            <div className="space-y-6">
              <div>
                <h4 className="text-lg font-semibold text-[#EDE8DC] mb-3">Time Management Before Season End</h4>
                <p className="text-[#9C978E] leading-relaxed text-[0.9375rem]">
                  With the season end approaching, efficient time management becomes crucial. On average, players need 15-20 wins to climb from one division to the next, assuming a 50% win rate. If you're currently Silver II and aiming for Gold IV, you'll need approximately 60-80 games, which could take 30-40 hours of gameplay. Calculate how many hours you can dedicate per week and set realistic goals. Remember that win streaks grant bonus LP gains, so focusing on improving your gameplay rather than just grinding games is often more efficient.
                </p>
              </div>
              <div>
                <h4 className="text-lg font-semibold text-[#EDE8DC] mb-3">Champion Pool Optimization</h4>
                <p className="text-[#9C978E] leading-relaxed text-[0.9375rem]">
                  For end-of-season climbing, most high-elo players recommend mastering 2-3 champions for your main role rather than playing a wide variety. This allows you to focus on macro gameplay, decision-making, and game sense rather than constantly learning new champion mechanics. Choose champions with consistent win rates across all elos, strong soloqueue carry potential, and minimal ban rates. Avoid newly released or recently reworked champions during your final ranked push, as they often have unstable win rates and higher ban rates.
                </p>
              </div>
              <div>
                <h4 className="text-lg font-semibold text-[#EDE8DC] mb-3">Mental Health and Tilt Management</h4>
                <p className="text-[#9C978E] leading-relaxed text-[0.9375rem]">
                  The pressure of season-end climbing can lead to tilting, which significantly decreases your win rate. Professional players recommend taking a 15-minute break after every loss and stopping for the day after two consecutive losses. Your mental state directly impacts your decision-making, so playing while tilted often results in more losses and wasted time. Consider implementing a "stop at" rule where you quit for the day once you hit a certain number of losses or reach a specific time, regardless of your current LP.
                </p>
              </div>
            </div>
          </section>

          <section className="border-t border-white/10 py-12">
            <h2 className="text-2xl font-semibold text-[#EDE8DC] mb-6 tracking-tight">Frequently Asked Questions</h2>
            <div className="space-y-6">
              <div className="border-b border-white/10 pb-6">
                <h4 className="text-base font-semibold text-[#EDE8DC] mb-3">When does the LoL ranked season end?</h4>
                <p className="text-[#9C978E] leading-relaxed text-[0.9375rem]">The current ranked season is scheduled to end on {formattedEndDate}. The live countdown at the top of the page updates every second so you can see exactly how long is left before the ranked reset and reward distribution.</p>
              </div>
              <div className="border-b border-white/10 pb-6">
                <h4 className="text-base font-semibold text-[#EDE8DC] mb-3">Do ranks reset every split?</h4>
                <p className="text-[#9C978E] leading-relaxed text-[0.9375rem]">Each split triggers a soft reset that partially shifts your LP, but the full season reset happens at the end of the season. Split milestones reset so you can earn fresh rewards. The main countdown defaults to the full season, but you can click a split name on the progress bar to focus the timer on that split.</p>
              </div>
              <div className="border-b border-white/10 pb-6">
                <h4 className="text-base font-semibold text-[#EDE8DC] mb-3">What happens to rewards at the reset?</h4>
                <p className="text-[#9C978E] leading-relaxed text-[0.9375rem]">Rewards are distributed based on your highest rank during the season with Honor Level 2+. Victorious skin, border, and icons arrive a few weeks after the cutoff. If you decayed from Platinum to Gold, you still earn Platinum rewards as long as you maintained honor requirements.</p>
              </div>
              <div className="border-b border-white/10 pb-6">
                <h4 className="text-base font-semibold text-[#EDE8DC] mb-3">Can I still earn rewards if I decay before season end?</h4>
                <p className="text-[#9C978E] leading-relaxed text-[0.9375rem]">Yes! Rewards are based on your highest rank achieved during the season, not your ending rank. If you reached Platinum but decayed to Gold due to inactivity, you'll still receive Platinum rewards. However, you must maintain Honor Level 2 or above to be eligible. Players who were chat restricted, banned, or have low honor levels may not receive any rewards regardless of their rank.</p>
              </div>
              <div className="border-b border-white/10 pb-6">
                <h4 className="text-base font-semibold text-[#EDE8DC] mb-3">How long does it take to receive season rewards?</h4>
                <p className="text-[#9C978E] leading-relaxed text-[0.9375rem]">Riot Games typically distributes end-of-season rewards within 2-4 weeks after the season concludes. The distribution happens in waves across different regions and rank tiers. You'll receive an in-client notification when your rewards are ready, including your Victorious skin, borders, icons, and any other earned cosmetics. If you haven't received rewards within a month and you're eligible, contact Riot Support.</p>
              </div>
              <div className="border-b border-white/10 pb-6">
                <h4 className="text-base font-semibold text-[#EDE8DC] mb-3">What is the Victorious skin for this season?</h4>
                <p className="text-[#9C978E] leading-relaxed text-[0.9375rem]">Riot Games typically announces the Victorious skin champion 2-4 weeks before the season ends. The champion is usually selected based on their impact during the season's competitive meta and must have been released at least 1 year prior. The Victorious skin is only available through ranked rewards and cannot be purchased, crafted, or obtained through any other means after the season ends, making it a prestigious and exclusive reward.</p>
              </div>
              <div className="border-b border-white/10 pb-6">
                <h4 className="text-base font-semibold text-[#EDE8DC] mb-3">Is this website affiliated with Riot Games?</h4>
                <p className="text-[#9C978E] leading-relaxed text-[0.9375rem]">No, LoL Season Timer is an independent, fan-created tool designed to help the League of Legends community track season deadlines. We are not affiliated with, endorsed by, sponsored by, or officially connected to Riot Games, Inc. League of Legends, LoL, and all associated logos and trademarks are property of Riot Games, Inc. We simply provide a convenient countdown service for players.</p>
              </div>
              <div className="border-b border-white/10 pb-6">
                <h4 className="text-base font-semibold text-[#EDE8DC] mb-3">How accurate is the countdown timer?</h4>
                <p className="text-[#9C978E] leading-relaxed text-[0.9375rem]">Our timer is synchronized with the official season end date announced by Riot Games and updates in real-time using your device's system clock. The accuracy is within one second. However, in rare cases, Riot may extend or adjust the season end date due to server issues, major bugs, or other unforeseen circumstances. We monitor official Riot announcements and update our timer immediately if any changes are announced.</p>
              </div>
              <div className="border-b border-white/10 pb-6">
                <h4 className="text-base font-semibold text-[#EDE8DC] mb-3">Can I embed this timer on my stream or website?</h4>
                <p className="text-[#9C978E] leading-relaxed text-[0.9375rem]">Yes! We offer an embeddable version of the timer specifically designed for content creators, streamers, and community websites. The embed option provides a clean, customizable countdown widget that automatically updates without requiring refreshes. You can adjust the colors, size, and display options to match your stream overlay or website design. Check our Tools page for embed instructions and customization options.</p>
              </div>
              <div>
                <h4 className="text-base font-semibold text-[#EDE8DC] mb-3">What's the difference between ranked solo/duo and flex queue?</h4>
                <p className="text-[#9C978E] leading-relaxed text-[0.9375rem]">League of Legends features two separate ranked ladders: Solo/Duo Queue and Flex Queue. Solo/Duo allows you to queue alone or with one other player and is considered the primary competitive ladder by most players and professional scouts. Flex Queue allows groups of 1, 2, 3, or 5 players and has its own separate ranking system. Both queues have their own season-end rewards, so you can earn rewards from both if you reach Gold or higher in each. Most players prioritize Solo/Duo as it's seen as a more accurate measure of individual skill.</p>
              </div>
            </div>
          </section>
        </div>

        <p className="text-center text-[11px] text-[#6E6A63] mt-10">Last updated: {lastUpdatedLabel}</p>
      </main>

      {/* Footer */}
      <footer className="mt-8 border-t border-white/10 py-8 text-center text-xs text-[#6E6A63]" role="contentinfo">
        <div className="mb-4">
          <StripeBuyButton variant="footer" />
        </div>
        <div className="mb-2 flex justify-center gap-4">
          <Link href="/privacy" className="hover:text-[#EDE8DC]">Privacy Policy</Link>
          <span>•</span>
          <Link href="/terms" className="hover:text-[#EDE8DC]">Terms of Service</Link>
        </div>
        <p>Live countdown timer for League of Legends ranked season end. Track season progress in real-time.</p>
        <p className="mt-1">© {new Date().getFullYear()} LoL Season Timer. Real-time LoL season tracking.</p>
      </footer>
    </div>
  );
}
