import { describe, expect, it } from 'vitest';
import { groupSavedAccounts } from '@/lib/decay/storage';
import type { SavedDecayAccount } from '@/lib/decay/types';

function account(
  overrides: Partial<SavedDecayAccount> & Pick<SavedDecayAccount, 'puuid' | 'queueMode' | 'savedAt'>
): SavedDecayAccount {
  return {
    gameName: 'Beru',
    tagLine: '0214',
    region: 'NA',
    regionServer: 'na1',
    cachedData: {
      puuid: overrides.puuid,
      gameName: 'Beru',
      tagLine: '0214',
      region: 'NA',
      regionServer: 'na1',
      queueMode: overrides.queueMode,
      rankData: [],
      matchHistory: [],
      decay: {
        isDecayEligible: false,
        isCurrentlyDecaying: false,
        bankedDays: 0,
        maxBankedDays: 0,
        daysUntilDecay: 0,
        lpLossPerDecay: 0,
        lastMatchAt: null,
        daysSinceLastGame: 0,
        tier: 'MASTER',
        leaguePoints: 10,
      },
      fetchedAt: overrides.savedAt,
    },
    ...overrides,
  };
}

describe('groupSavedAccounts', () => {
  it('collapses the same player across queues into one suggestion', () => {
    const groups = groupSavedAccounts([
      account({ puuid: 'p1', queueMode: 'tft', savedAt: 2 }),
      account({ puuid: 'p1', queueMode: 'solo', savedAt: 1 }),
      account({
        puuid: 'p2',
        queueMode: 'flex',
        savedAt: 3,
        gameName: 'Other',
        tagLine: 'NA1',
      }),
    ]);

    expect(groups).toHaveLength(2);
    expect(groups[0]?.queues).toEqual(['solo', 'tft']);
    expect(groups[0]?.representative.queueMode).toBe('tft');
    expect(groups[1]?.gameName).toBe('Other');
  });

  it('hides other tools and collapses the same Riot ID even if puuids differ', () => {
    const groups = groupSavedAccounts(
      [
        account({ puuid: 'lol-puuid', queueMode: 'solo', savedAt: 1 }),
        account({ puuid: 'tft-puuid', queueMode: 'tft', savedAt: 2 }),
      ],
      { modes: ['tft'], preferQueue: 'tft' }
    );

    expect(groups).toHaveLength(1);
    expect(groups[0]?.queues).toEqual(['tft']);
    expect(groups[0]?.puuid).toBe('tft-puuid');
  });
});
