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
