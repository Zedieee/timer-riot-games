import type { Metadata } from 'next';
import Navigation from '@/app/components/Navigation';
import SupportButton from '@/app/components/SupportButton';
import AdSense from '@/app/components/AdSense';
import Link from 'next/link';
import { absoluteUrl, pageMetadata } from '@/lib/seo/site';

export const metadata: Metadata = pageMetadata({
  title: 'LoL Ranked Tools & Calculators | Season 2026',
  description:
    'Free League of Legends ranked calculators and tools. Calculate games needed to climb, estimate time to reach your target rank, and plan your ranked journey.',
  path: '/tools',
  keywords: [
    'lol tools',
    'league of legends calculator',
    'ranked tools',
    'lol rank calculator',
    'league tools',
    'lol season 2026 tools',
    'ranked calculator',
    'league calculators',
  ],
  openGraph: {
    url: absoluteUrl('/tools'),
    type: 'website',
    title: 'LoL Ranked Tools & Calculators | Season 2026',
    description:
      'Free League of Legends ranked calculators and tools. Calculate games needed to climb, estimate time to reach your target rank, and plan your ranked journey.',
  },
});

export default function ToolsPage() {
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
      description: 'Free decay calculator for Diamond, Master, Grandmaster and Challenger — banked days, LP risk, and last ranked game',
      href: '/lol-decay-calculator',
      icon: '⏳',
      features: ['Banked days estimate', 'Last ranked game', 'Browser cache', 'Riot API refresh'],
      tag: 'Diamond+',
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
    {
      title: 'Games Calculator',
      description:
        'Quick games-needed estimate with region cutoffs, account import, and editable LP gains',
      href: '/tools/games-calculator',
      icon: '🎮',
      features: ['Account lookup', 'Server cutoffs', 'Custom LP swings', 'Best/worst scenarios'],
      tag: 'Quick & Easy',
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#000000] to-[#0A0E12]">
      <Navigation />

      <main className="max-w-6xl mx-auto px-6 sm:px-8 py-16">
        {/* Header */}
        <div className="text-center mb-16">
          <h1 className="text-5xl font-bold text-[#F0E6D2] mb-4 tracking-tight">
            LoL Ranked Tools
          </h1>
          <p className="text-[#A09B8C] text-xl max-w-2xl mx-auto">
            Free calculators and tools to help you climb the ranked ladder in Season 2025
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
              className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-8 hover:border-[#C8AA6E] transition-all hover:scale-[1.02] group"
            >
              {/* Tag */}
              <div className="flex items-start justify-between mb-4">
                <div className="text-5xl">{tool.icon}</div>
                <span className="bg-[#C8AA6E] text-black text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                  {tool.tag}
                </span>
              </div>

              {/* Title & Description */}
              <h2 className="text-2xl font-bold text-[#F0E6D2] mb-3 group-hover:text-[#C8AA6E] transition-colors">
                {tool.title}
              </h2>
              <p className="text-[#A09B8C] leading-relaxed mb-6">
                {tool.description}
              </p>

              {/* Features */}
              <div className="space-y-2">
                {tool.features.map((feature, index) => (
                  <div key={index} className="flex items-center text-[#A09B8C] text-sm">
                    <span className="text-[#C8AA6E] mr-2">✓</span>
                    {feature}
                  </div>
                ))}
              </div>

              {/* CTA */}
              <div className="mt-6 text-[#C8AA6E] font-semibold group-hover:text-[#F0E6D2] transition-colors">
                Use Calculator →
              </div>
            </Link>
          ))}
        </div>

        {/* FAQ Section */}
        <div className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-10">
          <h2 className="text-3xl font-bold text-[#F0E6D2] mb-8 tracking-tight">
            Frequently Asked Questions
          </h2>
          
          <div className="space-y-6">
            <div>
              <h3 className="text-xl font-semibold text-[#F0E6D2] mb-2">
                How accurate are these calculators?
              </h3>
              <p className="text-[#A09B8C] leading-relaxed">
                Our calculators use the official LP system from League of Legends (100 LP per division, ~20 LP per win) 
                and statistical models based on winrate. Actual results may vary based on your MMR, but estimates are 
                typically within 10-15% of reality.
              </p>
            </div>

            <div>
              <h3 className="text-xl font-semibold text-[#F0E6D2] mb-2">
                Which calculator should I use?
              </h3>
              <p className="text-[#A09B8C] leading-relaxed">
                Use the <strong className="text-[#C8AA6E]">Rank Climb Calculator</strong> if you want detailed analysis 
                including your exact LP, daily requirements, and success probability. Use the{' '}
                <strong className="text-[#C8AA6E]">Games Calculator</strong> for a quick estimate without specific LP tracking.
              </p>
            </div>

            <div>
              <h3 className="text-xl font-semibold text-[#F0E6D2] mb-2">
                Do these tools require my Riot account?
              </h3>
              <p className="text-[#A09B8C] leading-relaxed">
                Optional. You can type rank and LP by hand, or look up your Riot ID to autofill Solo/Duo
                rank, LP and winrate. Apex climbs also pull live Grandmaster / Challenger cutoffs for
                the server you pick.
              </p>
            </div>

            <div>
              <h3 className="text-xl font-semibold text-[#F0E6D2] mb-2">
                How is winrate calculated?
              </h3>
              <p className="text-[#A09B8C] leading-relaxed">
                You can find your winrate in your League client profile, or on sites like OP.GG, U.GG, or Mobalytics. 
                We recommend using your recent ranked winrate (last 20-50 games) for the most accurate predictions.
              </p>
            </div>
          </div>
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
