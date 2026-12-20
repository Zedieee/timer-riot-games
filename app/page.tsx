import { RANKED_2026_REWARDS, RANKED_YEAR_PROGRESS } from '@/lib/riot/ranked-rewards';
import type { Metadata } from 'next';
import RankedSeasonCountdown from './components/RankedSeasonCountdown';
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
  buildRankedLandingMetadata,
  describeRankedSeason,
} from '@/lib/seo/season-landing';
import { homeFaqItems } from '@/lib/seo/home-faq';

export async function generateMetadata(): Promise<Metadata> {
  return buildRankedLandingMetadata({
    path: '/',
    titlePrefix: 'LoL Ranked Season Tracker',
    season: describeRankedSeason(await getSeasonData(), new Date()),
    keywords: [
      'when does lol season end',
      'lol season end countdown',
      'league of legends ranked reset',
      'lol ranked reset timer',
      'lol split end',
    ],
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
  const season = await getSeasonData();
  const { seasonName } = season;
  const featuredNews = await getFeaturedNews();
  const description = describeRankedSeason(season, new Date());
  const faqs = homeFaqItems(description.summary);

  return (
    <div className="flex min-h-screen flex-col bg-site-canvas">
      <JsonLd season={description} faqs={faqs} />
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
            <p className="mb-4 text-sm text-site-dim">Ranked season tracker</p>
            <h1 className="max-w-[14ch] text-4xl font-semibold leading-[1.05] tracking-tight text-site-text sm:text-5xl">
              When does the League of Legends ranked season end?
            </h1>
            <p className="mt-5 max-w-[42ch] text-sm leading-relaxed text-site-muted">
              This timer tracks the full ranked season plus every split/act announced by Riot for this year.
              Use the split bar below the timer to focus the countdown on a specific split, or keep it on the full season to see when the ranked season ends.
            </p>
            <div className="mt-6 flex flex-wrap gap-x-4 gap-y-2 text-sm text-site-muted">
              <Link href="/lol-season-end" className="underline decoration-white/20 underline-offset-4 hover:text-site-text hover:decoration-site-accent">LoL season end</Link>
              <Link href="/lol-ranked-reset" className="underline decoration-white/20 underline-offset-4 hover:text-site-text hover:decoration-site-accent">Ranked reset time</Link>
              <Link href="/lol-split-end" className="underline decoration-white/20 underline-offset-4 hover:text-site-text hover:decoration-site-accent">Split end countdown</Link>
              <Link href="/tft-set-end" className="underline decoration-white/20 underline-offset-4 hover:text-site-text hover:decoration-site-accent">TFT set end</Link>
              <Link href="/lp-cutoff/na/challenger" className="underline decoration-white/20 underline-offset-4 hover:text-site-text hover:decoration-site-accent">LP cutoff</Link>
            </div>
          </div>

          <RankedSeasonCountdown season={season} initialNow={new Date().getTime()} />
        </section>
        
        {/* Content Sections - VISIBLE */}
        <div className="mt-8">
          {/* Newsletter Signup */}
          <NewsletterSignup />

          <section className="border-t border-site-contrast/10 py-12">
            <h2 className="text-2xl font-semibold text-site-text mb-5 tracking-tight">When does the LoL season end?</h2>
            <p className="text-site-muted leading-relaxed text-[0.9375rem] mb-4">
              {description.summary} See the ranked reset page for the reset and queue reopening schedule.
            </p>
            <p className="text-site-muted leading-relaxed text-[0.9375rem]">
              Each split has its own end date and reward objective. Use the split selector on the timer to focus on a specific split, or open the dedicated countdowns for <Link href="/lol-split-end" className="text-site-text underline decoration-site-accent/40 underline-offset-4 hover:decoration-site-accent">LoL split end dates</Link> and the <Link href="/lol-ranked-reset" className="text-site-text underline decoration-site-accent/40 underline-offset-4 hover:decoration-site-accent">ranked reset timer</Link>.
            </p>
          </section>

          <section className="border-t border-site-contrast/10 py-12">
            <h2 className="text-2xl font-semibold text-site-text mb-5 tracking-tight">What happens when the season ends?</h2>
            <ul className="space-y-3 text-site-muted text-[0.9375rem]">
              <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-site-dim before:rounded-full">The rank reset belongs to the new ranked year.</li>
              <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-site-dim before:rounded-full">{RANKED_2026_REWARDS.delivery}</li>
              <li className="pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-site-dim before:rounded-full">Riot announced a temporary queue closure between Ranked 2026 and Ranked Rush 2027.</li>
            </ul>
          </section>

          <section className="border-t border-site-contrast/10 py-12">
            <h2 className="text-2xl font-semibold text-site-text mb-5 tracking-tight">What rewards do players get?</h2>
            <div className="space-y-4 text-site-muted text-[0.9375rem]">
              <p>{RANKED_2026_REWARDS.eligibility}</p>
              <p>{RANKED_2026_REWARDS.chromas} {RANKED_2026_REWARDS.annualPeak}</p>
              <p>See <Link href={RANKED_2026_REWARDS.sourceUrl} className="underline">Riot’s Ranked 2026 rewards guide</Link> for the full list.</p>
              <p>Planning your last ranked games? Use the <Link href="/rank-rush" className="text-site-text underline decoration-site-accent/40 underline-offset-4 hover:decoration-site-accent">Rank Rush</Link> guide for last-minute climb plans.</p>
            </div>
          </section>

          <section className="border-t border-site-contrast/10 py-12">
            <h2 className="text-2xl font-semibold text-site-text mb-5 tracking-tight">Dedicated countdown pages</h2>
            <div className="grid md:grid-cols-2 gap-4 text-sm text-site-muted">
              <Link href="/lol-season-end" className="group rounded-2xl border border-site-contrast/10 bg-site-surface p-4 transition-colors hover:border-site-accent/40">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-site-text font-semibold">LoL season end</span>
                  <span className="text-[11px] text-site-dim">Global</span>
                </div>
                <p>Full ranked season countdown with split selector.</p>
              </Link>
              <Link href="/lol-ranked-reset" className="group rounded-2xl border border-site-contrast/10 bg-site-surface p-4 transition-colors hover:border-site-accent/40">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-site-text font-semibold">LoL ranked reset</span>
                  <span className="text-[11px] text-site-dim">Full reset</span>
                </div>
                <p>Rank reset and queue reopening schedule.</p>
              </Link>
              <Link href="/lol-split-end" className="group rounded-2xl border border-site-contrast/10 bg-site-surface p-4 transition-colors hover:border-site-accent/40">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-site-text font-semibold">LoL split end</span>
                  <span className="text-[11px] text-site-dim">Splits</span>
                </div>
                <p>Active split countdown with Split 1/2/3 pages.</p>
              </Link>
              <Link href="/tft-set-end" className="group rounded-2xl border border-site-contrast/10 bg-site-surface p-4 transition-colors hover:border-site-accent/40">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-site-text font-semibold">TFT set end</span>
                  <span className="text-[11px] text-site-dim">TFT</span>
                </div>
                <p>Teamfight Tactics set end timer and next-set window.</p>
              </Link>
              <Link href="/rank-rush" className="group rounded-2xl border border-site-contrast/10 bg-site-surface p-4 transition-colors hover:border-site-accent/40">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-site-text font-semibold">Rank Rush</span>
                  <span className="text-[11px] text-site-dim">Guide</span>
                </div>
                <p>Shareable last-week checklist with countdown.</p>
              </Link>
              <Link href="/lol-season-end-na" className="group rounded-2xl border border-site-contrast/10 bg-site-surface p-4 transition-colors hover:border-site-accent/40">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-site-text font-semibold">Region timers</span>
                  <span className="text-[11px] text-site-dim">NA • EUW • LAN</span>
                </div>
                <p>Region-specific countdowns for NA, EUW, and LAN.</p>
              </Link>
              <Link href="/lp-cutoff/na/challenger" className="group rounded-2xl border border-site-contrast/10 bg-site-surface p-4 transition-colors hover:border-site-accent/40">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-site-text font-semibold">LP cutoff tracker</span>
                  <span className="text-[11px] text-site-dim">Challenger & GM</span>
                </div>
                <p>Live Challenger and Grandmaster LP cutoff for every server.</p>
              </Link>
            </div>
          </section>

          <section className="border-t border-site-contrast/10 py-12">
            <h2 className="text-2xl font-semibold text-site-text mb-5 tracking-tight">What is LoL Season Timer?</h2>
            <p className="text-site-muted leading-relaxed text-[0.9375rem] mb-4">
              League of Legends Season Timer is your definitive real-time countdown tracker for the current ranked season end date. Every year, millions of players worldwide compete in League of Legends ranked matches to climb the ladder and earn prestigious end-of-season rewards. However, many players lose track of when the season actually ends, missing their chance to reach their desired rank or claim their hard-earned rewards.
            </p>
            <p className="text-site-muted leading-relaxed text-[0.9375rem] mb-4">
              Our timer provides precise, second-by-second tracking of the remaining time in the current season. Unlike static date announcements that require you to calculate the time yourself, our countdown automatically updates and accounts for all time zones, ensuring you always know exactly how much time you have left to achieve your ranked goals. Whether you&apos;re pushing for Gold to get that Victorious skin, grinding to Diamond for bragging rights, or making a final push to Challenger, knowing exactly when the season ends is crucial for planning your ranked journey.
            </p>
            <p className="text-site-muted leading-relaxed text-[0.9375rem] mb-4">
              The tool also shows your season progress as a percentage, helping you visualize how much of the season has passed and how much time remains. This is particularly useful for players who set time-based goals or want to pace their ranked climb throughout the season. With over 180 million monthly players globally, League of Legends remains one of the world&apos;s most competitive games, and missing the season deadline means waiting months for another chance at ranked rewards.
            </p>
            <p className="text-site-muted leading-relaxed text-[0.9375rem]">
              Beyond the main timer, LoL Season Timer offers curated League of Legends news, free ranked calculators on the <Link href="/tools" className="text-site-text underline decoration-site-accent/40 underline-offset-4 hover:decoration-site-accent">Tools</Link> page, an embeddable countdown for streams and websites, and email reminders before the season ends. We are also planning future countdowns for Teamfight Tactics, Valorant ranked acts and upcoming Riot titles like 2XKO.
            </p>
          </section>

          {featuredNews.length > 0 && (
            <section className="border-t border-site-contrast/10 py-12">
              <div className="flex items-center justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-2xl font-semibold text-site-text tracking-tight">Featured LoL News</h2>
                  <p className="text-site-muted text-sm mt-1">
                    Hand-picked recent articles from our news section, focusing on updates that matter for ranked players.
                  </p>
                </div>
                <Link
                  href="/news"
                  className="hidden text-sm text-site-text underline decoration-white/20 underline-offset-4 hover:decoration-site-accent sm:inline-flex"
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
                      className="group flex flex-col overflow-hidden rounded-2xl border border-site-contrast/10 bg-site-surface transition-colors hover:border-site-accent/40"
                    >
                      <div className="p-5 flex flex-col flex-1">
                        <div className="mb-2 flex items-center justify-between gap-3 text-xs text-site-dim">
                          <span>
                            {article.category}
                          </span>
                          <span>{dateLabel}</span>
                        </div>
                        <h3 className="mb-2 text-lg font-semibold text-site-text">
                          {article.title}
                        </h3>
                        <p className="text-site-muted text-sm leading-relaxed mb-3 flex-1">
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
                  className="inline-flex text-sm text-site-text underline decoration-white/20 underline-offset-4 hover:decoration-site-accent"
                >
                  View all news →
                </Link>
              </div>
            </section>
          )}

          <div className="grid md:grid-cols-2 gap-8">
            <section className="border-t border-site-contrast/10 py-12">
              <h3 className="text-xl font-bold text-site-text mb-4 tracking-tight">Current Season: {seasonName}</h3>
              <p className="text-site-muted leading-relaxed text-[0.9375rem] mb-4">
                The countdown follows the selected server’s ranked season cutoff.
              </p>
              <p className="text-site-muted leading-relaxed text-[0.9375rem]">
                For Ranked 2026, Riot announced the season cutoff in each server’s local time. Use the regional selector for NA, LAN or EUW.
              </p>
            </section>

            <section className="border-t border-site-contrast/10 py-12">
              <h3 className="text-xl font-bold text-site-text mb-4 tracking-tight">Why Season End Matters</h3>
              <p className="text-site-muted leading-relaxed text-[0.9375rem] mb-4">
                The season cutoff determines your final standing. Ranked 2026 chromas use that finish, while the icon and emote use your highest tier across the year.
              </p>
              <ul className="space-y-3">
                <li className="text-site-muted text-[0.9375rem] pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-site-dim before:rounded-full">Ranked rewards distribution including exclusive Victorious skins</li>
                <li className="text-site-muted text-[0.9375rem] pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-site-dim before:rounded-full">Final deadline to climb ranks and achieve personal goals</li>
                <li className="text-site-muted text-[0.9375rem] pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-site-dim before:rounded-full">Season-end ranked borders and profile icons</li>
                <li className="text-site-muted text-[0.9375rem] pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-site-dim before:rounded-full">Rank soft resets for new season placement matches</li>
                <li className="text-site-muted text-[0.9375rem] pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-site-dim before:rounded-full">Ranked queues pause between Ranked 2026 and Ranked Rush 2027</li>
              </ul>
            </section>
          </div>

          <section className="border-t border-site-contrast/10 py-12">
            <h2 className="text-2xl font-semibold text-site-text mb-6 tracking-tight">Understanding LoL Ranked Seasons</h2>
            <div className="space-y-6">
              <div>
                <h4 className="text-lg font-semibold text-site-text mb-3">What Are Ranked Seasons?</h4>
                <p className="text-site-muted leading-relaxed text-[0.9375rem]">
                  League of Legends divides each ranked year into three seasons with their own themes and rewards. The ranked ladder consists of nine tiers: Iron, Bronze, Silver, Gold, Platinum, Emerald, Diamond, Master, Grandmaster, and Challenger. Most tiers have four divisions (IV through I), while Master and above have no divisions.
                </p>
              </div>
              <div>
                <h4 className="text-lg font-semibold text-site-text mb-3">Season Rewards Explained</h4>
                <p className="text-site-muted leading-relaxed text-[0.9375rem]">
                  {RANKED_2026_REWARDS.border} {RANKED_2026_REWARDS.capsule}
                </p>
              </div>
              <div>
                <h4 className="text-lg font-semibold text-site-text mb-3">How Splits and Acts Work</h4>
                <p className="text-site-muted leading-relaxed text-[0.9375rem] mb-3">
                  {RANKED_YEAR_PROGRESS}
                </p>
                <p className="text-site-muted leading-relaxed text-[0.9375rem]">
                  This site tracks every official split/act for the current season. The progress bar under the main timer is divided into sections for each split, and you can click a split name to see a dedicated countdown for that part of the season. That way you always know both how long is left in the full season and how much time remains to finish your current split rewards.
                </p>
              </div>
              <div>
                <h4 className="text-lg font-semibold text-site-text mb-3">Transition to Ranked 2027</h4>
                <p className="text-site-muted leading-relaxed text-[0.9375rem]">
                  To check the next ranked year, visit the <Link href="/lol-ranked-reset" className="underline">rank reset and queue reopening schedule</Link>.
                </p>
              </div>
            </div>
          </section>

          <section className="border-t border-site-contrast/10 py-12">
            <h2 className="text-2xl font-semibold text-site-text mb-6 tracking-tight">Ranked Climbing Strategies</h2>
            <div className="space-y-6">
              <div>
                <h4 className="text-lg font-semibold text-site-text mb-3">Time Management Before Season End</h4>
                <p className="text-site-muted leading-relaxed text-[0.9375rem]">
                  With the season end approaching, efficient time management becomes crucial. On average, players need 15-20 wins to climb from one division to the next, assuming a 50% win rate. If you&apos;re currently Silver II and aiming for Gold IV, you&apos;ll need approximately 60-80 games, which could take 30-40 hours of gameplay. Calculate how many hours you can dedicate per week and set realistic goals. Remember that win streaks grant bonus LP gains, so focusing on improving your gameplay rather than just grinding games is often more efficient.
                </p>
              </div>
              <div>
                <h4 className="text-lg font-semibold text-site-text mb-3">Champion Pool Optimization</h4>
                <p className="text-site-muted leading-relaxed text-[0.9375rem]">
                  For end-of-season climbing, most high-elo players recommend mastering 2-3 champions for your main role rather than playing a wide variety. This allows you to focus on macro gameplay, decision-making, and game sense rather than constantly learning new champion mechanics. Choose champions with consistent win rates across all elos, strong soloqueue carry potential, and minimal ban rates. Avoid newly released or recently reworked champions during your final ranked push, as they often have unstable win rates and higher ban rates.
                </p>
              </div>
              <div>
                <h4 className="text-lg font-semibold text-site-text mb-3">Mental Health and Tilt Management</h4>
                <p className="text-site-muted leading-relaxed text-[0.9375rem]">
                  The pressure of season-end climbing can lead to tilting, which significantly decreases your win rate. Professional players recommend taking a 15-minute break after every loss and stopping for the day after two consecutive losses. Your mental state directly impacts your decision-making, so playing while tilted often results in more losses and wasted time. Consider implementing a &quot;stop at&quot; rule where you quit for the day once you hit a certain number of losses or reach a specific time, regardless of your current LP.
                </p>
              </div>
            </div>
          </section>

          <section className="border-t border-site-contrast/10 py-12">
            <h2 className="text-2xl font-semibold text-site-text mb-6 tracking-tight">Frequently Asked Questions</h2>
            <div className="space-y-6">
              {faqs.map((item, index, items) => (
                <div
                  key={item.question}
                  className={index < items.length - 1 ? 'border-b border-site-contrast/10 pb-6' : undefined}
                >
                  <h3 className="mb-3 text-base text-site-text">{item.question}</h3>
                  <p className="text-[0.9375rem] leading-relaxed text-site-muted">{item.answer}</p>
                </div>
              ))}
            </div>
          </section>
        </div>

      </main>

      {/* Footer */}
      <footer className="mt-8 border-t border-site-contrast/10 py-8 text-center text-xs text-site-dim" role="contentinfo">
        <div className="mb-4">
          <StripeBuyButton variant="footer" />
        </div>
        <div className="mb-2 flex justify-center gap-4">
          <Link href="/privacy" className="hover:text-site-text">Privacy Policy</Link>
          <span>•</span>
          <Link href="/terms" className="hover:text-site-text">Terms of Service</Link>
        </div>
        <p>Live countdown timer for League of Legends ranked season end. Track season progress in real-time.</p>
        <p className="mt-1">© {new Date().getFullYear()} LoL Season Timer. Real-time LoL season tracking.</p>
      </footer>
    </div>
  );
}
