import type { RiotRegion } from "./types";

const CONTINENT_MAP: Record<RiotRegion, string> = {
  NA: "americas",
  EUW: "europe",
  EUNE: "europe",
  KR: "asia",
  BR: "americas",
  OCE: "sea",
  JP: "asia",
  LAN: "americas",
  LAS: "americas",
  RU: "europe",
  TR: "europe",
};

export const VALID_REGIONS: RiotRegion[] = [
  "NA",
  "EUW",
  "EUNE",
  "KR",
  "BR",
  "OCE",
  "JP",
  "LAN",
  "LAS",
  "RU",
  "TR",
];

export function getContinent(region: string): string | null {
  return CONTINENT_MAP[region as RiotRegion] ?? null;
}

export function isValidRegion(region: string): region is RiotRegion {
  return VALID_REGIONS.includes(region as RiotRegion);
}

/**
 * Regional routing host for match/account cluster APIs (match-v5, tft-match-v1).
 * League/TFT league endpoints use {@link getContinent} from the UI region or platform mapping.
 */
const PLATFORM_TO_REGIONAL_ROUTING: Record<string, string> = {
  na1: "americas",
  br1: "americas",
  la1: "americas",
  la2: "americas",
  euw1: "europe",
  eun1: "europe",
  tr1: "europe",
  ru: "europe",
  me1: "europe",
  kr: "asia",
  jp1: "asia",
  oc1: "sea",
  sg2: "sea",
  tw2: "sea",
  vn2: "sea",
  ph2: "sea",
  th2: "sea",
  id2: "sea",
};

/** Maps a platform host (e.g. na1) to tft-match-v1 / match-v5 routing (e.g. americas). */
export function getRegionalRoutingForPlatform(platform: string): string | null {
  const key = platform.trim().toLowerCase();
  return Object.hasOwn(PLATFORM_TO_REGIONAL_ROUTING, key) ? PLATFORM_TO_REGIONAL_ROUTING[key] : null;
}

export function isRiotRoutingHost(host: string): boolean {
  return Object.values(CONTINENT_MAP).includes(host) || getRegionalRoutingForPlatform(host) !== null;
}
