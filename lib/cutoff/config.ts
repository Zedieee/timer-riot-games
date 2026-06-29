import type { RiotRegion } from '@/lib/decay/types';
import type { ApexTier } from '@/lib/riot/apex-cutoff';

export const CUTOFF_REGIONS: RiotRegion[] = [
  'NA',
  'EUW',
  'EUNE',
  'KR',
  'BR',
  'OCE',
  'JP',
  'LAN',
  'LAS',
  'RU',
  'TR',
];

export const CUTOFF_TIERS: ApexTier[] = ['challenger', 'grandmaster'];

export const REGION_LABELS: Record<RiotRegion, string> = {
  NA: 'North America',
  EUW: 'Europe West',
  EUNE: 'Europe Nordic & East',
  KR: 'Korea',
  BR: 'Brazil',
  OCE: 'Oceania',
  JP: 'Japan',
  LAN: 'Latin America North',
  LAS: 'Latin America South',
  RU: 'Russia',
  TR: 'Türkiye',
};

export const TIER_LABELS: Record<ApexTier, string> = {
  challenger: 'Challenger',
  grandmaster: 'Grandmaster',
};

/** Parse a URL slug (e.g. "lan") into a RiotRegion, or null if unsupported. */
export function parseRegionSlug(slug: string): RiotRegion | null {
  const upper = slug.toUpperCase() as RiotRegion;
  return CUTOFF_REGIONS.includes(upper) ? upper : null;
}

/** Parse a URL slug (e.g. "challenger") into an ApexTier, or null if unsupported. */
export function parseTierSlug(slug: string): ApexTier | null {
  const lower = slug.toLowerCase() as ApexTier;
  return CUTOFF_TIERS.includes(lower) ? lower : null;
}

export function regionSlug(region: RiotRegion): string {
  return region.toLowerCase();
}
