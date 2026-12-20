import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Home, { generateMetadata as homeMetadata } from '@/app/(site)/page';
import SeasonEnd, { generateMetadata as seasonMetadata } from '@/app/(site)/lol-season-end/page';
import NaPage, { generateMetadata as naMetadata } from '@/app/(site)/lol-season-end-na/page';
import LanPage, { generateMetadata as lanMetadata } from '@/app/(site)/lol-season-end-lan/page';
import EuwPage, { generateMetadata as euwMetadata } from '@/app/(site)/lol-season-end-euw/page';
import { generateMetadata as resetMetadata } from '@/app/(site)/lol-ranked-reset/page';
import { metadata as splitMetadata } from '@/app/(site)/lol-split-end/page';
import { metadata as split1Metadata } from '@/app/(site)/lol-split-1-end/page';
import { metadata as split2Metadata } from '@/app/(site)/lol-split-2-end/page';
import Split3, { metadata as split3Metadata } from '@/app/(site)/lol-split-3-end/page';
import { metadata as rankRushMetadata } from '@/app/(site)/rank-rush/page';
import { FaqJsonLd } from '@/lib/seo/faq-json-ld';
import { describeRankedSeason } from '@/lib/seo/season-landing';
import { absoluteUrl } from '@/lib/seo/site';

const fixture = vi.hoisted(() => ({
  startDate: '2026-01-08T08:00:00Z',
  endDate: '2027-01-07T07:59:59Z',
  seasonName: 'Test Ranked 2026',
  splits: [{
    splitNumber: 3, splitName: 'Test split 3', startDate: '2026-07-29T07:00:00Z',
    endDate: '2027-01-07T07:59:59Z',
  }],
}));

vi.mock('@/app/api/lib/getSeasonData', () => ({ getSeasonData: async () => fixture }));
vi.mock('@/sanity/env', () => ({ isSanityConfigured: () => false }));
vi.mock('@/lib/sanity/client', () => ({ fetchSanity: vi.fn() }));
vi.mock('@/app/components/Navigation', () => ({ default: () => null }));
vi.mock('@/app/components/AdSense', () => ({ default: () => null }));
vi.mock('@/app/components/StripeBuyButton', () => ({ default: () => null }));

const network = vi.fn(() => { throw new Error('Unexpected network request'); });
beforeEach(() => {
  network.mockClear();
  vi.stubGlobal('fetch', network);
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2027-01-07T06:30:00Z'));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  expect(network).not.toHaveBeenCalled();
});

function jsonLdNodes(markup: string) {
  return [...markup.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .flatMap(([, json]) => JSON.parse(json));
}

describe('ranked season metadata and FAQ', () => {
  it('renders the full NA countdown and period choices before hydration', async () => {
    const markup = renderToStaticMarkup(await Home());
    expect(markup).toContain('When does the League of Legends ranked season end?');
    expect(markup).toContain('Ranked server');
    expect(markup).toContain('<option value="LAN">Latin America North (LAN)</option>');
    expect(markup).toContain('Countdown period');
    expect(markup).toContain('Full season');
    expect(markup).toContain('dateTime="2027-01-07T07:59:59.000Z"');
    expect(markup).toMatch(/role="timer"[\s\S]*class="sr-only">01<\/[\s\S]*class="sr-only">29<\/[\s\S]*class="sr-only">59<\//);
  });

  it.each([
    ['/', Home, homeMetadata, 'January 6, 2027', 'scheduled to end'],
    ['/lol-season-end', SeasonEnd, seasonMetadata, 'January 6, 2027', 'scheduled to end'],
    ['/lol-season-end-na', NaPage, naMetadata, 'January 6, 2027', 'scheduled to end'],
    ['/lol-season-end-lan', LanPage, lanMetadata, 'January 6, 2027', 'ended on'],
    ['/lol-season-end-euw', EuwPage, euwMetadata, '6 January 2027', 'ended on'],
  ] as const)('aligns %s with the local cutoff and leaves its canonical in place',
    async (path, Page, getMetadata, date, status) => {
      const metadata = await getMetadata();
      expect(metadata.title).toContain('(2026)');
      expect(metadata.title).toContain(date);
      expect(metadata.description).toContain(status);
      expect(metadata.description).toContain(date);
      expect(metadata.alternates?.canonical).toBe(absoluteUrl(path));
      expect(metadata.openGraph).toMatchObject({
        url: absoluteUrl(path), title: metadata.title, description: metadata.description,
      });
      expect(metadata.twitter).toMatchObject({ title: metadata.title, description: metadata.description });

      const markup = renderToStaticMarkup(await Page());
      const visible = markup.replace(/<script[^>]*>[\s\S]*?<\/script>/g, '');
      expect(visible).toContain(metadata.description);
      const nodes = jsonLdNodes(markup);
      const faqs = nodes.filter((node) => node['@type'] === 'FAQPage');
      expect(faqs).toHaveLength(1);
      expect(faqs[0].mainEntity[0].acceptedAnswer.text).toBe(metadata.description);
      if (path === '/') {
        expect(nodes.find((node) => node['@type'] === 'WebApplication')).toMatchObject({
          url: absoluteUrl('/'), description: metadata.description,
        });
      }
    },
  );

  it('reports the closing minute without giving the 2026 season the next calendar year', () => {
    expect(describeRankedSeason(fixture, new Date('2027-01-07T07:59:00Z'), 'NA')).toMatchObject({
      year: 2026, phase: 'closing',
    });
    expect(describeRankedSeason(fixture, new Date('2027-01-07T07:59:59Z'), 'NA')).toMatchObject({
      year: 2026, phase: 'ended',
    });
  });

  it('keeps the reset, split and Rank Rush canonicals and their social URLs', async () => {
    for (const [path, metadata] of [
      ['/lol-ranked-reset', await resetMetadata()],
      ['/lol-split-end', splitMetadata],
      ['/lol-split-1-end', split1Metadata],
      ['/lol-split-2-end', split2Metadata],
      ['/lol-split-3-end', split3Metadata],
      ['/rank-rush', rankRushMetadata],
    ] as const) {
      expect(metadata.alternates?.canonical).toBe(absoluteUrl(path));
      expect(metadata.openGraph?.url).toBe(absoluteUrl(path));
    }
    expect(renderToStaticMarkup(await Split3())).toContain('January 6, 2027');
  });

  it('preserves text containing angle brackets in parsed FAQ JSON-LD', () => {
    const answer = 'The sample label is <regional cutoff>.';
    const markup = renderToStaticMarkup(<FaqJsonLd items={[{ question: 'Example?', answer }]} />);
    expect(markup).not.toContain('<regional cutoff>');
    expect(jsonLdNodes(markup)[0].mainEntity[0].acceptedAnswer.text).toBe(answer);
  });
});
