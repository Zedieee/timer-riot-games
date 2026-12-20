import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Prototype from '../../../prototype';
import { previewClocks } from '../../../ranked-preview-clock';
import { directions, directionsInfo, screens, themes } from '../../../variants';

export const metadata: Metadata = {
  title: 'End of Season · Design review',
  robots: { index: false, follow: false },
};

export function generateStaticParams() {
  return directions.flatMap((direction) =>
    screens.flatMap((screen) => themes.map((theme) => ({ direction, screen, theme })))
  );
}

export default async function PrototypePage({ params, searchParams }: {
  params: Promise<{ direction: string; screen: string; theme: string }>;
  searchParams: Promise<{ region?: string; tier?: string; game?: string; viewport?: string; clock?: string; splitMotion?: string }>;
}) {
  const route = await params;
  const direction = directions.find((option) => option === route.direction);
  const screen = screens.find((option) => option === route.screen);
  const theme = themes.find((option) => option === route.theme);
  if (!direction || !screen || !theme) notFound();

  const query = await searchParams;
  const region = query.region === 'EUW' || query.region === 'LAN' ? query.region : 'NA';
  const clock = previewClocks.find((option) => option === query.clock) ?? 'default';
  const splitMotion = direction === 'a' && screen === 'home' && query.splitMotion === 'gsap';
  return <Prototype key={[direction, screen, theme, query.region, query.tier, query.game, query.viewport, clock, splitMotion].join('/')}
    direction={direction} screen={screen} theme={theme} directionName={directionsInfo[direction].name}
    initialRegion={region} clock={clock} initialTier={query.tier === 'grandmaster' ? 'Grandmaster' : 'Challenger'}
    initialGame={query.game === 'tft' ? 'TFT' : 'LoL'} initialMobile={query.viewport === 'mobile'} splitMotion={splitMotion} />;
}
