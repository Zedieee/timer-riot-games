/** LoL Solo/Duo — match-v5 queue id 420 */
export const LOL_SOLO_QUEUE_TYPE = 'RANKED_SOLO_5x5';
export const LOL_SOLO_MATCH_QUEUE = 420;

/** LoL Flex — match-v5 queue id 440 */
export const LOL_FLEX_QUEUE_TYPE = 'RANKED_FLEX_SR';
export const LOL_FLEX_MATCH_QUEUE = 440;

/** TFT ranked — tft-match-v1 queue id 1100 */
export const TFT_RANKED_QUEUE_TYPE = 'RANKED_TFT';
export const TFT_RANKED_MATCH_QUEUE = 1100;

export type DecayQueueMode = 'solo' | 'flex' | 'tft';

export type DecayRuleset = 'lol' | 'tft';

export interface DecayQueueConfig {
  mode: DecayQueueMode;
  ruleset: DecayRuleset;
  rankQueueType: string;
  matchQueueId: number;
  riotAccountGame: 'lol' | 'tft';
  label: string;
  shortLabel: string;
  playNoun: string;
}

export const DECAY_QUEUE_CONFIG: Record<DecayQueueMode, DecayQueueConfig> = {
  solo: {
    mode: 'solo',
    ruleset: 'lol',
    rankQueueType: LOL_SOLO_QUEUE_TYPE,
    matchQueueId: LOL_SOLO_MATCH_QUEUE,
    riotAccountGame: 'lol',
    label: 'Solo/Duo',
    shortLabel: 'Solo',
    playNoun: 'ranked solo game',
  },
  flex: {
    mode: 'flex',
    ruleset: 'lol',
    rankQueueType: LOL_FLEX_QUEUE_TYPE,
    matchQueueId: LOL_FLEX_MATCH_QUEUE,
    riotAccountGame: 'lol',
    label: 'Flex',
    shortLabel: 'Flex',
    playNoun: 'ranked flex game',
  },
  tft: {
    mode: 'tft',
    ruleset: 'tft',
    rankQueueType: TFT_RANKED_QUEUE_TYPE,
    matchQueueId: TFT_RANKED_MATCH_QUEUE,
    riotAccountGame: 'tft',
    label: 'TFT Ranked',
    shortLabel: 'TFT',
    playNoun: 'TFT ranked game',
  },
};

export function parseDecayQueueMode(value: string | null): DecayQueueMode | null {
  if (value === 'solo' || value === 'flex' || value === 'tft') return value;
  return null;
}