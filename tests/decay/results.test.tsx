import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DecayResults, DecayRules } from '@/app/components/decay/DecayResults';
import { calculateDecay } from '@/lib/decay/calculateDecay';
import { DECAY_QUEUE_CONFIG, type DecayQueueMode } from '@/lib/decay/queues';
import type { DecayApiResponse } from '@/lib/decay/types';

const now = Date.UTC(2026, 11, 10);

function result(mode: DecayQueueMode, tier: string, idleDays: number, override?: Partial<DecayApiResponse>) {
  const queue = DECAY_QUEUE_CONFIG[mode];
  const rank = { queueType: queue.rankQueueType, tier, rank: 'II', leaguePoints: 61, wins: 30, losses: 22 };
  const rankData = [{ ...rank, queueType: 'OTHER', leaguePoints: 999 }, rank];
  const matchHistory = Array.from({ length: 5 }, (_, i) => ({
    matchId: 'fixture-' + i, timestamp: now - idleDays * 86400000 - i * 3600000,
  }));
  const data: DecayApiResponse = {
    gameName: 'Fixture', tagLine: 'TEST', puuid: 'fake', region: 'NA', regionServer: 'na1',
    queueMode: mode, rankData, matchHistory, fetchedAt: now, historyStatus: 'complete',
    decay: calculateDecay(rankData, matchHistory, { queueType: rank.queueType, ruleset: queue.ruleset }, now),
    ...override,
  };
  return renderToStaticMarkup(<>
    <DecayResults data={data} queue={queue} busy={false} onRefresh={() => {}} />
    <DecayRules queue={queue} />
  </>);
}

describe('ranked decay results', () => {
  it.each([
    ['solo', 'DIAMOND', 'Solo/Duo', 420, '26 / 28', 50],
    ['flex', 'MASTER', 'Flex', 440, '12 / 14', 75],
    // Four older matches are in cycle -1, then one in cycle 0, then two idle days.
    ['tft', 'GRANDMASTER', 'TFT Ranked', 1100, '2 / 14', 150],
  ] as const)('displays the %s estimate from the calculator', (mode, tier, label, id, days, loss) => {
    const html = result(mode, tier, 2);
    expect(html).toContain('Rank · ' + label);
    expect(html).toContain('queue ' + id);
    expect(html).toContain('61 LP');
    expect(html).not.toContain('999 LP');
    expect(html).toContain(days + ' days protected');
    expect(html).toContain('>' + loss + ' LP<');
  });

  it.each(['empty', 'partial', 'unavailable', undefined] as const)('hides untrusted saved estimates (%s)', historyStatus => {
    const html = result('tft', 'CHALLENGER', 30, { historyStatus });
    expect(html).toContain('Decay estimate unavailable');
    expect(html).not.toContain('Decay risk estimated');
    expect(html).not.toContain('days protected');
  });

  it('distinguishes exhausted protection from an ineligible TFT tier', () => {
    expect(result('flex', 'MASTER', 14)).toContain('Decay risk estimated');
    const html = result('tft', 'DIAMOND', 30);
    expect(html).toContain('No decay risk');
    expect(html).not.toContain('Today');
    expect(html).not.toContain('Infinity');
  });

  it('does not substitute a different rank for an unranked queue', () => {
    const html = result('flex', 'MASTER', 0, { rankData: [], decay: null });
    expect(html).toContain('Rank · Flex');
    expect(html).toContain('Unranked');
    expect(html).not.toContain('Solo');
  });
});
