import Image from 'next/image';
import PageMasthead from '@/app/components/PageMasthead';
import layout from '@/app/design-system/legacy-layout.module.css';
import styles from './tools.module.css';
import type { Metadata } from 'next';
import { InlineBannerAd } from '@/app/components/InContentAd';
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
      title: 'Rank Climb Calculator',
      description:
        'Load your Riot account, pick a server, and climb with live GM/Challenger LP cutoffs plus custom +LP/−LP swings',
      href: '/tools/rank-calculator',
      emblem: 'platinum',
      features: ['Account lookup', 'Live server cutoffs', '+LP / −LP swings', 'Daily pace'],
      tag: 'Solo/Duo',
    },
    {
      title: 'LP Cutoff Tracker',
      description: 'Live Challenger and Grandmaster LP cutoff for every server, with 30-day trend charts',
      href: '/lp-cutoff/na/challenger',
      emblem: 'challenger',
      features: ['All 11 regions', 'Challenger & GM', '48h LP delta', '30-day chart'],
      tag: 'All servers',
    },
    {
      title: 'LoL Decay Calculator',
      description:
        'Solo/Duo or Flex — banked days, LP risk, and last ranked game for Diamond+',
      href: '/lol-decay-calculator',
      emblem: 'diamond',
      features: ['Solo & Flex queues', 'Banked days', 'Last ranked game', 'Riot API refresh'],
      tag: 'Diamond+',
    },
    {
      title: 'TFT LP Cutoff Tracker',
      description: 'Live TFT Challenger and Grandmaster LP cutoff for every server, with a 30-day trend',
      href: '/tft-lp-cutoff/na/challenger',
      emblem: 'grandmaster',
      features: ['TFT ranked ladder', 'Challenger & GM', '48h LP delta', '30-day chart'],
      tag: 'All servers',
    },
    {
      title: 'TFT Decay Calculator',
      description:
        'TFT ranked decay for Master+ — banked games, LP loss rates, and your last ranked TFT match',
      href: '/tft-decay-calculator',
      emblem: 'master',
      features: ['Master+ only', 'Banked games', 'LP/day by tier', 'TFT match history'],
      tag: 'Master+',
    },
  ];

  return (
    <main className={styles.page}>
      <PageMasthead kicker="League of Legends · Teamfight Tactics" title="LoL Ranked Tools">
        Free calculators and tools to help you climb the ranked ladder in {seasonName}
      </PageMasthead>
      <div className={layout.container}>
        <div className={styles.tools}>
          {tools.map(tool => (
            <Link key={tool.href} href={tool.href} data-game={tool.href.startsWith('/tft') ? 'tft' : 'lol'}>
              <Image src={`/ranked-emblems/${tool.emblem}.png`} width={120} height={120} alt="" />
              <div>
                <span>{tool.href.startsWith('/tft') ? 'Teamfight Tactics' : 'League of Legends'} · {tool.tag}</span>
                <h2>{tool.title} <span aria-hidden="true">→</span></h2>
                <p>{tool.description}</p>
                <ul>{tool.features.map(feature => <li key={feature}>{feature}</li>)}</ul>
              </div>
            </Link>
          ))}
        </div>
        <InlineBannerAd slot="2152315107" className="my-6" />
        <section className={styles.faq}>
          <h2 className="text-3xl font-bold text-site-text mb-8 tracking-tight">
            Frequently Asked Questions
          </h2>
          
          <div className="space-y-6">
            <div>
              <h3 className="text-xl font-semibold text-site-text mb-2">
                How accurate are these calculators?
              </h3>
              <p className="text-site-muted leading-relaxed">
                The climb estimate uses your win rate, LP per win and LP per loss. Actual results
                depend on your matches, changes in MMR and movement in regional LP targets.
              </p>
            </div>

            <div>
              <h3 className="text-xl font-semibold text-site-text mb-2">
                What does the Rank Climb Calculator show?
              </h3>
              <p className="text-site-muted leading-relaxed">
                The <strong className="text-site-accent">Rank Climb Calculator</strong> estimates games needed,
                daily pace, and time required from your current rank/LP to a target — including live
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
        </section>
      </div>
    </main>
  );
}
