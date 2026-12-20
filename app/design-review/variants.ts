export const directions = ['a', 'c'] as const;
export const screens = ['home', 'cutoff'] as const;
export const themes = ['light', 'dark'] as const;

export type Direction = (typeof directions)[number];
export type Screen = (typeof screens)[number];
export type Theme = (typeof themes)[number];
export type Region = 'NA' | 'EUW' | 'LAN';
export type Tier = 'Challenger' | 'Grandmaster';
export type Game = 'LoL' | 'TFT';

export const directionsInfo = {
  a: { name: 'Competitive Legacy', description: 'Editorial hierarchy, warm gold and a panoramic arena.' },
  c: { name: 'Competitive Observatory', description: 'A denser data layout with clear comparisons and a cooler palette.' },
};

export function previewPath(direction: Direction, screen: Screen, theme: Theme) {
  return ['/design-review', direction, screen, theme].join('/');
}
