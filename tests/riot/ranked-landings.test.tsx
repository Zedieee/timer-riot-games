import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Current from '@/app/(site)/lol-split-end/page';
import First from '@/app/(site)/lol-split-1-end/page';
import Second from '@/app/(site)/lol-split-2-end/page';
import Final from '@/app/(site)/lol-split-3-end/page';
import Na from '@/app/(site)/lol-season-end-na/page';
import Lan from '@/app/(site)/lol-season-end-lan/page';
import Euw from '@/app/(site)/lol-season-end-euw/page';
import SplitLanding from '@/app/components/SplitLanding';

const season = vi.hoisted(() => ({
  startDate: '2026-01-08T08:00:00.000Z',
  endDate: '2027-01-07T07:59:59.000Z',
  seasonName: 'Fictional season',
  splits: [
    { splitNumber: 1, splitName: 'First', startDate: '2026-01-08T08:00:00.000Z', endDate: '2026-04-29T07:00:00.000Z' },
    { splitNumber: 2, splitName: 'Second', startDate: '2026-05-01T07:00:00.000Z', endDate: '2026-07-29T07:00:00.000Z' },
    { splitNumber: 3, splitName: 'Final', startDate: '2026-07-29T07:00:00.000Z', endDate: '2027-01-07T07:59:59.000Z' },
  ],
}));
vi.mock('@/app/api/lib/getSeasonData', () => ({ getSeasonData: async () => season }));
vi.mock('@/app/components/SideRailAds', () => ({ default: () => null }));

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-06-01T00:00:00Z'));
  vi.stubGlobal('fetch', () => { throw new Error('Unexpected network request'); });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('LoL landing pages before hydration', () => {
  it.each([
    [Current, 2, 'LoL split end countdown'],
    [First, 1, 'LoL Split 1 end countdown'],
    [Second, 2, 'LoL Split 2 end countdown'],
    [Final, 3, 'LoL Split 3 end countdown'],
  ] as const)('renders the requested period and deadline on %s', async (Page, number, heading) => {
    const html = renderToStaticMarkup(await Page());
    expect(html).toContain('>' + heading + '</h1>');
    expect(html).toContain('role="timer"');
    expect(html).toContain('Split ' + number + (number === 1 ? ' closed' : ' closes in'));
    expect(html.match(/<time dateTime="([^"]+)"/)?.[1]).toBe(season.splits[number - 1].endDate);
    expect(html.includes('Ranked bracket')).toBe(number === 3);
  });

  it.each([
    ['2026-04-29T06:59:59Z', 1],
    ['2026-04-29T07:00:00Z', 2],
    ['2026-07-29T07:00:00Z', 3],
  ] as const)('selects the active or upcoming split at %s', async (now, number) => {
    vi.setSystemTime(new Date(now));
    expect(renderToStaticMarkup(await Current())).toContain('Split ' + number + ' closes in');
  });

  it('identifies a full-season fallback when a specific split is missing', () => {
    const html = renderToStaticMarkup(<SplitLanding season={{ ...season, splits: season.splits.slice(1) }}
      splitNumber={1} now={Date.now()} />);
    expect(html).toContain('Split 1 deadline is unavailable');
    expect(html).toContain('Season progress');
    expect(html.match(/<time dateTime="([^"]+)"/)?.[1]).toBe(season.endDate);
  });

  it.each([
    [Na, 'NA', '2027-01-07T07:59:59.000Z'],
    [Lan, 'LAN', '2027-01-07T05:59:59.000Z'],
    [Euw, 'EUW', '2027-01-06T23:59:59.000Z'],
  ] as const)('keeps %s fixed before and at its regional deadline', async (Page, region, end) => {
    vi.setSystemTime(Date.parse(end) - 1000);
    const html = renderToStaticMarkup(await Page());
    expect(html).toContain('When does the LoL season end in ' + region + '?');
    expect(html).toContain('dateTime="' + end + '"');
    if (region === 'EUW') expect(html).toContain('23:59:59 GMT</time>');
    expect(html).not.toContain('Ranked server');
    expect(html).toContain('Ranked 2026 is closing');
    expect(html).toContain('Master+');
    vi.setSystemTime(Date.parse(end));
    expect(renderToStaticMarkup(await Page())).toContain('Ranked 2026 has ended');
  });
});
