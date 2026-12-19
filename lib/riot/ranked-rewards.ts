import { RANKED_2026_CALENDAR } from './ranked-calendar';

const skin = 'Victorious Riven';

export const RANKED_2026_REWARDS = {
  skin,
  eligibility: `For Worlds 2026, ${skin} requires Honor level 3 or higher and 15 ranked wins during the season. Wins in Solo/Duo and Flex count toward the same total. The skin has no minimum rank.`,
  chromas: 'Riven’s Victorious chromas follow your final tier and include lower tiers above Iron.',
  annualPeak: 'The ranked icon and emote reflect your highest tier across 2026.',
  border: 'The Victorious skin border requires all 2026 Victorious skins and reflects your highest tier that ranked year.',
  capsule: 'Riven’s Series 2 Eternals capsule has its own requirement. Complete your placement matches to qualify, even if you did not finish the ranked win objective.',
  delivery: 'Riot is distributing Ranked 2026 rewards throughout patch 27.1. Contact Riot Support if you are still missing rewards by patch 27.2.',
  sourceUrl: RANKED_2026_CALENDAR.sources.seasonEnd,
} as const;

export const RANKED_YEAR_PROGRESS =
  'Rank usually carries between seasons within the ranked year. The annual reset comes with the new ranked year, and Riot can announce targeted exceptions.';
