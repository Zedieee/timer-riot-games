import { describe, expect, it } from 'vitest';
import { tftApexLeagueUrl } from '@/lib/riot/tft-apex-cutoff';

describe('tftApexLeagueUrl', () => {
  it('hits the TFT league endpoint for ranked, not the League of Legends path', () => {
    expect(tftApexLeagueUrl('NA', 'challenger')).toBe(
      'https://na1.api.riotgames.com/tft/league/v1/challenger?queue=RANKED_TFT'
    );
    expect(tftApexLeagueUrl('EUW', 'grandmaster')).toBe(
      'https://euw1.api.riotgames.com/tft/league/v1/grandmaster?queue=RANKED_TFT'
    );
    expect(tftApexLeagueUrl('LAN', 'master')).toBe(
      'https://la1.api.riotgames.com/tft/league/v1/master?queue=RANKED_TFT'
    );
  });
});
