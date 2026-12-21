import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Home from '@/app/(site)/page';
import GuidesPage from '@/app/(site)/guides/page';
import SeasonEndPage from '@/app/(site)/lol-season-end/page';
import RankedResetPage from '@/app/(site)/lol-ranked-reset/page';
import NaPage from '@/app/(site)/lol-season-end-na/page';
import LanPage from '@/app/(site)/lol-season-end-lan/page';
import EuwPage from '@/app/(site)/lol-season-end-euw/page';
import RankRushPage from '@/app/(site)/rank-rush/page';
import SplitEndPage from '@/app/(site)/lol-split-end/page';
import { buildReminderEmailHtml } from '@/lib/newsletter/email-template';

vi.mock('@/app/api/lib/getSeasonData', () => ({
  getSeasonData: async () => ({
    startDate: '2026-01-08T08:00:00Z',
    endDate: '2027-01-07T07:59:59Z',
    seasonName: 'Ranked 2026 test season',
    splits: [],
  }),
}));
vi.mock('@/sanity/env', () => ({ isSanityConfigured: () => false }));
vi.mock('@/lib/sanity/client', () => ({ fetchSanity: vi.fn() }));
vi.mock('@/app/components/Navigation', () => ({ default: () => null }));
vi.mock('@/app/components/AdSense', () => ({ default: () => null }));
vi.mock('@/app/components/StripeBuyButton', () => ({ default: () => null }));

const unexpectedFetch = vi.fn(() => { throw new Error('Unexpected network request'); });

beforeEach(() => {
  unexpectedFetch.mockClear();
  vi.stubGlobal('fetch', unexpectedFetch);
});

afterEach(() => {
  vi.unstubAllGlobals();
  expect(unexpectedFetch).not.toHaveBeenCalled();
});

function separateFaqMarkup(markup: string) {
  const scripts = [...markup.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  const faq = scripts.map(([, json]) => JSON.parse(json)).find((data) => data['@type'] === 'FAQPage');
  return {
    visible: markup.replace(/<script[^>]*>[\s\S]*?<\/script>/g, ''),
    faq: faq?.mainEntity as { acceptedAnswer: { text: string } }[] | undefined,
  };
}

describe('Ranked 2026 rewards content', () => {
  it.each([
    ['home', Home], ['season end', SeasonEndPage], ['ranked reset', RankedResetPage],
    ['NA', NaPage], ['LAN', LanPage], ['EUW', EuwPage], ['guides', GuidesPage], ['Rank Rush', RankRushPage],
  ] as const)('publishes consistent eligibility on %s', async (_name, Page) => {
    const markup = renderToStaticMarkup(await Page());
    const { visible } = separateFaqMarkup(markup);
    expect(visible).toContain('Victorious Riven requires Honor level 3 or higher and 15 ranked wins');
    expect(visible).toContain('Wins in Solo/Duo and Flex count toward the same total');
    expect(visible).toContain('The skin has no minimum rank');
    expect(markup).not.toMatch(/Honor (?:Level )?2\b|Lock Gold|Aim for Gold|double rewards|based on your peak rank/i);
  });

  it('describes reward-specific ranks, delivery, the border and the capsule', async () => {
    const { visible } = separateFaqMarkup(renderToStaticMarkup(await Home()));
    expect(visible).toContain('follow your final tier and include lower tiers above Iron');
    expect(visible).toContain('icon and emote reflect your highest tier across 2026');
    expect(visible).toContain('border requires all 2026 Victorious skins');
    expect(visible).toContain('Complete your placement matches to qualify');
    expect(visible).toContain('throughout patch 27.1');
    expect(visible).toContain('by patch 27.2');
    expect(visible).not.toMatch(/2-3 months|mini-reset|Each split triggers a soft reset/i);
  });

  it.each([['season end', SeasonEndPage], ['NA', NaPage]] as const)(
    'publishes the same reward answer in the visible FAQ and JSON-LD on %s',
    async (_name, Page) => {
      const { visible, faq } = separateFaqMarkup(renderToStaticMarkup(await Page()));
      const answer = faq?.find(({ acceptedAnswer }) => /final tier|Honor level 3/.test(acceptedAnswer.text));
      expect(answer).toBeDefined();
      expect(visible).toContain(answer?.acceptedAnswer.text);
    }
  );

  it('shows the annual reset rule without presenting every split as a reset', async () => {
    const markup = renderToStaticMarkup(await SplitEndPage());
    expect(markup).toContain('Rank usually carries between seasons within the ranked year');
    expect(markup).toContain('Riot can announce targeted exceptions');
    expect(markup).not.toMatch(/preseason|mini-reset/i);
  });

  it('renders the reminder locally without promising every reward by final rank', () => {
    const html = buildReminderEmailHtml({
      daysRemaining: 7,
      seasonEndDate: '2027-01-07T07:59:59Z',
      seasonName: 'Fictitious season',
      unsubscribeUrl: 'https://example.test/unsubscribe',
    });
    expect(html).toContain('Check the season’s ranked reward requirements');
    expect(html).not.toContain('Secure ranked rewards at your final tier');
  });
});
