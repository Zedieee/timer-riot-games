import type { Metadata } from 'next';
import Navigation from '@/app/components/Navigation';
import SupportButton from '@/app/components/SupportButton';
import AdSense from '@/app/components/AdSense';
import Link from 'next/link';
import { pageMetadata } from '@/lib/seo/site';
import { getSeasonData } from '@/app/api/lib/getSeasonData';

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const { seasonName } = await getSeasonData();
  const title = `LoL Ranked Tools & Calculators | ${seasonName}`;
  const description =
    'Free League of Legends ranked calculators and tools. Calculate games needed to climb, estimate time to reach your target rank, and plan your ranked journey.';

  return pageMetadata({
    title,
    description,
    path: '/tools',
    keywords: [
      'lol tools',
      'league of legends calculator',
      'ranked tools',
      'lol rank calculator',
      'league tools',
      `${seasonName} tools`,
      'ranked calculator',
      'league calculators',
    ],
  });
}

export default async function ToolsPage() {
  const { seasonName } = await getSeasonData();
  const tools = [
    {
      title: 'LP Cutoff Tracker',
      description: 'Live Challenger and Grandmaster LP cutoff for every server, with 30-day trend charts',
      href: '/lp-cutoff/na/challenger',
      icon: '🏆',
      features: ['All 11 regions', 'Challenger & GM', '48h LP delta', '30-day chart'],
      tag: 'New',
    },
    {
      title: 'LoL Decay Calculator',
      description:
        'Solo/Duo or Flex — banked days, LP risk, and last ranked game for Diamond+',
      href: '/lol-decay-calculator',
      icon: '⏳',
      features: ['Solo & Flex queues', 'Banked days', 'Last ranked game', 'Riot API refresh'],
      tag: 'Diamond+',
    },
    {
      title: 'TFT LP Cutoff Tracker',
      description: 'Live TFT Challenger and Grandmaster LP cutoff for every server, with a 30-day trend',
      href: '/tft-lp-cutoff/na/challenger',
      icon: '🎯',
      features: ['TFT ranked ladder', 'Challenger & GM', '48h LP delta', '30-day chart'],
      tag: 'TFT',
    },
    {
      title: 'TFT Decay Calculator',
      description:
        'TFT ranked decay for Master+ — banked games, LP loss rates, and your last ranked TFT match',
      href: '/tft-decay-calculator',
      icon: '🎲',
      features: ['Master+ only', 'Banked games', 'LP/day by tier', 'TFT match history'],
      tag: 'TFT',
    },
    {
      title: 'Rank Climb Calculator',
      description:
        'Load your Riot account, pick a server, and climb with live GM/Challenger LP cutoffs plus custom +LP/−LP swings',
      href: '/tools/rank-calculator',
      icon: '📊',
      features: ['Account lookup', 'Live server cutoffs', '+LP / −LP swings', 'Success probability'],
      tag: 'Most Popular',
    },
  ];

  return (
    <div className="min-h-screen bg-site-canvas">
      <Navigation />

      <main className="max-w-6xl mx-auto px-6 sm:px-8 py-16">
        {/* Header */}
        <div className="mb-16 max-w-xl">
          <h1 className="mb-4 text-5xl text-site-text">
            LoL Ranked Tools
          </h1>
          <p className="text-lg text-site-muted">
            Free calculators and tools to help you climb the ranked ladder in {seasonName}
          </p>
        </div>

        {/* In-content Ad - Tools header */}
        <div className="mb-12 flex justify-center">
          <AdSense
            adSlot="2152315107"
            style={{ display: 'block', width: '100%', maxWidth: 728, minHeight: 90 }}
          />
        </div>

        {/* Tools Grid */}
        <div className="grid md:grid-cols-2 gap-8 mb-16">
          {tools.map((tool) => (
            <Link
              key={tool.href}
              href={tool.href}
              className="bg-site-surface border border-site-contrast/10 rounded-xl p-8 hover:border-site-accent/40 transition-colors group"
            >
              {/* Tag */}
              <p className="mb-3 text-sm text-site-dim">{tool.tag}</p>
              <h2 className="mb-3 text-3xl text-site-text">
                {tool.title}
              </h2>
              <p className="text-site-muted leading-relaxed mb-6">
                {tool.description}
              </p>

              {/* Features */}
              <div className="space-y-2">
                {tool.features.map((feature, index) => (
                  <div key={index} className="flex items-center text-site-muted text-sm">
                    <span className="text-site-accent mr-2">✓</span>
                    {feature}
                  </div>
                ))}
              </div>

              {/* CTA */}
              <div className="mt-6 text-site-accent font-semibold group-hover:text-site-text transition-colors">
                Use Calculator →
              </div>
            </Link>
          ))}
        </div>

        {/* FAQ Section */}
        <div className="border-t border-site-contrast/10 py-12">
          <h2 className="text-3xl font-bold text-site-text mb-8 tracking-tight">
            Frequently Asked Questions
          </h2>
          
          <div className="space-y-6">
            <div>
              <h3 className="text-xl font-semibold text-site-text mb-2">
                How accurate are these calculators?
              </h3>
              <p className="text-site-muted leading-relaxed">
                Our calculators use the official LP system from League of Legends (100 LP per division, ~20 LP per win) 
                and statistical models based on winrate. Actual results may vary based on your MMR, but estimates are 
                typically within 10-15% of reality.
              </p>
            </div>

            <div>
              <h3 className="text-xl font-semibold text-site-text mb-2">
                What does the Rank Climb Calculator show?
              </h3>
              <p className="text-site-muted leading-relaxed">
                The <strong className="text-site-accent">Rank Climb Calculator</strong> estimates games needed,
                daily pace, and success probability from your current rank/LP to a target — including live
                Grandmaster and Challenger cutoffs when you aim for apex.
              </p>
            </div>

            <div>
              <h3 className="text-xl font-semibold text-site-text mb-2">
                Do these tools require my Riot account?
              </h3>
              <p className="text-site-muted leading-relaxed">
                Optional. You can type rank and LP by hand, or look up your Riot ID to autofill Solo/Duo
                rank, LP and winrate. Apex climbs also pull live Grandmaster / Challenger cutoffs for
                the server you pick.
              </p>
            </div>

            <div>
              <h3 className="text-xl font-semibold text-site-text mb-2">
                How is winrate calculated?
              </h3>
              <p className="text-site-muted leading-relaxed">
                You can find your winrate in your League client profile, or on sites like OP.GG, U.GG, or Mobalytics. 
                We recommend using your recent ranked winrate (last 20-50 games) for the most accurate predictions.
              </p>
            </div>
          </div>
        </div>
      </main>

      <footer className="text-center py-8 text-site-dim text-xs border-t border-site-contrast/10 mt-16">
        <div className="mb-4">
          <SupportButton />
        </div>
        <p>© {new Date().getFullYear()} LoL Season Timer</p>
      </footer>
    </div>
  );
}
