import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import RankedTransition from '@/app/components/RankedTransition';
import NaPage, { generateMetadata as naMetadata } from '@/app/(site)/lol-season-end-na/page';
import LanPage from '@/app/(site)/lol-season-end-lan/page';
import EuwPage from '@/app/(site)/lol-season-end-euw/page';
import ResetPage, { generateMetadata as resetMetadata } from '@/app/(site)/lol-ranked-reset/page';
import { getRanked2026Schedule, getRankedEventStatus, getRegionalSeason } from '@/lib/riot/ranked-calendar';

vi.mock('@/app/api/lib/getSeasonData', () => ({
  getSeasonData: async () => ({
    startDate: '2026-01-08T08:00:00Z',
    endDate: '2027-01-07T07:59:59Z',
    seasonName: 'Season 2026',
  }),
}));
vi.mock('@/app/components/Navigation', () => ({ default: () => null }));
vi.mock('@/app/components/AdSense', () => ({ default: () => null }));

const schedules = {
  NA: getRanked2026Schedule('NA'),
  LAN: getRanked2026Schedule('LAN'),
  EUW: getRanked2026Schedule('EUW'),
};

describe('ranked transition', () => {
  it('keeps the reset URL and describes separate events in the page and metadata', async () => {
    const metadata = await resetMetadata();
    expect(String(metadata.alternates?.canonical)).toMatch(/\/lol-ranked-reset$/);
    expect(metadata.title).toBe('When Does LoL Ranked Reset? 2027 Reset and Queue Reopening');
    const markup = renderToStaticMarkup(await ResetPage());
    expect(markup).toContain('Ranked 2026 season end');
    expect(markup).toContain('2027 rank reset');
    expect(markup).toContain('2027 ranked queues reopen');
  });

  it('renders closure with separate pending reset and reopening times', () => {
    const markup = renderToStaticMarkup(
      <RankedTransition initialNow={Date.parse('2027-01-07T08:00:00Z')} schedules={schedules} />
    );
    expect(markup).toContain('Ranked 2026 has ended.');
    expect(markup).toContain('Waiting for Riot to confirm the reset time.');
    expect(markup).toContain('Waiting for Riot to confirm the reopening time.');
    expect(markup).not.toContain('Queues reopen in');
  });

  it('uses the announced reopening time for its countdown even after an earlier reset', () => {
    const rankResetAt = '2027-01-07T09:00:00Z';
    const queuesReopenAt = '2027-01-07T20:00:00Z';
    const fixture = { ...schedules, NA: { ...schedules.NA, rankResetAt, queuesReopenAt } };
    const reopen = Date.parse(queuesReopenAt);
    const before = renderToStaticMarkup(<RankedTransition initialNow={reopen - 1} schedules={fixture} />);
    expect(before).toContain(`dateTime="${rankResetAt}"`);
    expect(before).toContain(`dateTime="${queuesReopenAt}"`);
    expect(before).toContain('Queues reopen in 0d 0h 0m 1s');
    for (const now of [reopen, reopen + 1]) {
      const after = renderToStaticMarkup(<RankedTransition initialNow={now} schedules={fixture} />);
      expect(after).toContain('The announced reopening time has arrived.');
      expect(after).not.toContain('Queues reopen in');
    }
  });

  it('treats an invalid announcement as pending', () => {
    expect(getRankedEventStatus('TBD', Date.parse('2027-01-07T08:00:00Z'))).toEqual({ phase: 'pending' });
  });
});

describe('regional season pages', () => {
  it('uses the local cutoff date and competitive year in NA metadata', async () => {
    const metadata = await naMetadata();
    expect(metadata.title).toContain('(2026)');
    expect(metadata.title).toContain('January 6, 2027');
    expect(String(metadata.alternates?.canonical)).toMatch(/\/lol-season-end-na$/);
  });

  it('renders NA before its cutoff while both LAN and EUW have ended', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2027-01-07T06:30:00Z'));
    try {
      const na = renderToStaticMarkup(await NaPage());
      expect(na).toContain('Ranked closes in');
      expect(na).toContain('dateTime="2027-01-07T07:59:59.000Z"');
      expect(na).not.toContain('Ranked 2026 has ended');
      const lan = renderToStaticMarkup(await LanPage());
      const euw = renderToStaticMarkup(await EuwPage());
      for (const markup of [lan, euw]) expect(markup).toContain('Ranked 2026 has ended');
      expect(euw).toContain('23:59 GMT');
    } finally {
      vi.useRealTimers();
    }
  });

  it('regionalizes the final split while preserving historical splits and manual dates', () => {
    const season = {
      startDate: '2026-01-08T08:00:00Z',
      endDate: '2027-01-07T07:59:59Z',
      splits: [
        { splitNumber: 1, splitName: 'First', startDate: '2026-01-08T08:00:00Z', endDate: '2026-04-29T07:00:00Z' },
        { splitNumber: 3, splitName: 'Final', startDate: '2026-07-29T07:00:00Z', endDate: '2027-01-07T07:59:59Z' },
      ],
    };
    const euw = getRegionalSeason(season, 'EUW');
    expect(euw.season.endDate).toBe('2027-01-06T23:59:59.000Z');
    expect(euw.season.splits).toEqual([season.splits[0], { ...season.splits[1], endDate: euw.season.endDate }]);
    const override = { ...season, endDate: '2027-01-08T08:00:00Z' };
    expect(getRegionalSeason(override, 'LAN')).toMatchObject({ season: override, cutoff: undefined });
  });
});
