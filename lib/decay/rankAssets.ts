const LOCAL_EMBLEM_BASE = "/ranked-emblems";

const APEX_TIERS = new Set(["MASTER", "GRANDMASTER", "CHALLENGER"]);

const TIER_SLUG: Record<string, string> = {
  IRON: "iron",
  BRONZE: "bronze",
  SILVER: "silver",
  GOLD: "gold",
  PLATINUM: "platinum",
  EMERALD: "emerald",
  DIAMOND: "diamond",
  MASTER: "master",
  GRANDMASTER: "grandmaster",
  CHALLENGER: "challenger",
};

export type TierTheme = {
  label: string;
  accent: string;
  glow: string;
  gradient: string;
};

export const TIER_THEMES: Record<string, TierTheme> = {
  IRON: {
    label: "Iron",
    accent: "#6B5B5E",
    glow: "rgba(107, 91, 94, 0.45)",
    gradient: "from-[#6B5B5E]/25 to-transparent",
  },
  BRONZE: {
    label: "Bronze",
    accent: "#A0633D",
    glow: "rgba(160, 99, 61, 0.45)",
    gradient: "from-[#A0633D]/25 to-transparent",
  },
  SILVER: {
    label: "Silver",
    accent: "#8FA4A9",
    glow: "rgba(143, 164, 169, 0.45)",
    gradient: "from-[#8FA4A9]/25 to-transparent",
  },
  GOLD: {
    label: "Gold",
    accent: "#CD8837",
    glow: "rgba(205, 136, 55, 0.45)",
    gradient: "from-[#CD8837]/25 to-transparent",
  },
  PLATINUM: {
    label: "Platinum",
    accent: "#25ACA7",
    glow: "rgba(37, 172, 167, 0.45)",
    gradient: "from-[#25ACA7]/25 to-transparent",
  },
  EMERALD: {
    label: "Emerald",
    accent: "#0AAC84",
    glow: "rgba(10, 172, 132, 0.45)",
    gradient: "from-[#0AAC84]/25 to-transparent",
  },
  DIAMOND: {
    label: "Diamond",
    accent: "#7B6CFF",
    glow: "rgba(123, 108, 255, 0.45)",
    gradient: "from-[#7B6CFF]/25 to-transparent",
  },
  MASTER: {
    label: "Master",
    accent: "#9D48E0",
    glow: "rgba(157, 72, 224, 0.45)",
    gradient: "from-[#9D48E0]/25 to-transparent",
  },
  GRANDMASTER: {
    label: "Grandmaster",
    accent: "#D04848",
    glow: "rgba(208, 72, 72, 0.45)",
    gradient: "from-[#D04848]/25 to-transparent",
  },
  CHALLENGER: {
    label: "Challenger",
    accent: "#F4C874",
    glow: "rgba(244, 200, 116, 0.45)",
    gradient: "from-[#F4C874]/25 to-transparent",
  },
};

const UNRANKED_THEME: TierTheme = {
  label: "Unranked",
  accent: "#5B5A56",
  glow: "rgba(91, 90, 86, 0.35)",
  gradient: "from-[#5B5A56]/20 to-transparent",
};

export function getTierTheme(tier: string | null | undefined): TierTheme {
  if (!tier) return UNRANKED_THEME;
  return TIER_THEMES[tier.toUpperCase()] ?? UNRANKED_THEME;
}

export function getRankEmblemUrl(tier: string | null | undefined): string {
  if (!tier) {
    return `${LOCAL_EMBLEM_BASE}/iron.png`;
  }

  const slug = TIER_SLUG[tier.toUpperCase()] ?? tier.toLowerCase();
  return `${LOCAL_EMBLEM_BASE}/${slug}.png`;
}

export function formatRankLabel(tier: string | null | undefined, rank: string): string {
  if (!tier) return "Unranked";

  const theme = getTierTheme(tier);
  const upper = tier.toUpperCase();
  const normalizedRank = rank?.trim().toUpperCase() ?? "";

  if (APEX_TIERS.has(upper)) {
    return theme.label;
  }

  if (
    normalizedRank &&
    normalizedRank !== "NA" &&
    normalizedRank !== upper &&
    !APEX_TIERS.has(normalizedRank)
  ) {
    return `${theme.label} ${rank.trim()}`;
  }

  return theme.label;
}

export function isApexTier(tier: string | null | undefined): boolean {
  if (!tier) return false;
  return APEX_TIERS.has(tier.toUpperCase());
}
