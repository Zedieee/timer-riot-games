import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Timer, { generateMetadata as timerMetadata } from '@/app/(site)/tft/page';
import End, { generateMetadata as endMetadata } from '@/app/(site)/tft-set-end/page';
import Next, { metadata as nextMetadata } from '@/app/(site)/tft-next-set/page';
import { absoluteUrl } from '@/lib/seo/site';

const set = vi.hoisted(() => ({
  setName: 'Fictional Arena', setNumber: 99, seasonName: 'Teamfight Tactics - Fictional Arena',
  startDate: '2026-12-02T08:00:00.000Z', endDate: '2027-03-10T07:00:00.000Z', endDateEstimated: true,
}));
vi.mock('@/app/api/lib/getTftSeasonData', () => ({ getTftSeasonData: async () => set }));
vi.mock('@/app/components/SideRailAds', () => ({ default: () => null }));

beforeEach(() => {
  set.endDateEstimated = true;
  vi.useFakeTimers();
  vi.setSystemTime(Date.parse(set.endDate) - 1000);
  vi.stubGlobal('fetch', () => { throw new Error('Unexpected network request'); });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('TFT set pages', () => {
  it.each([
    ['/tft', Timer, timerMetadata, 'TFT Set End Date Timer'],
    ['/tft-set-end', End, endMetadata, 'When does the current TFT set end?'],
    ['/tft-next-set', Next, async () => nextMetadata, 'TFT next set countdown'],
  ] as const)('keeps the %s SEO and active set timer before hydration', async (path, Page, meta, heading) => {
    const seo = await meta();
    expect(seo.alternates?.canonical).toBe(absoluteUrl(path));
    expect(seo.openGraph?.url).toBe(absoluteUrl(path));
    const html = renderToStaticMarkup(await Page());
    expect(html).toContain('>' + heading + '</h1>');
    expect(html).toContain('Fictional Arena');
    expect(html).toContain('Set 99');
    expect(html).toContain('tft-arena.webp');
    expect(html).not.toContain('tft-prismatic-tour.webp');
    expect(html).toContain('role="timer" aria-live="off"');
    expect(html).toContain('Time to estimated set end');
    expect(html).toContain('99.9%');
    expect(html).toContain('dateTime="' + set.endDate + '">March 9, 2027');
    expect(html).not.toContain('Ranked bracket');
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    for (const to of ['/tft', '/tft-set-end', '/tft-next-set']) expect(html).toContain('href="' + to + '"');
    const nodes = Array.from(html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g),
      match => JSON.parse(match[1])).flat();
    expect(nodes.filter(n => n['@type'] === 'WebApplication')).toHaveLength(1);
    expect(nodes.filter(n => n['@type'] === 'FAQPage')).toHaveLength(path === '/tft-set-end' ? 1 : 0);
  });

  it('uses the Prismatic Tour illustration only for Set 19 across all three routes', async () => {
    const original = { ...set };
    try {
      Object.assign(set, { setNumber: 19, setName: 'Prismatic Tour' });
      for (const Page of [Timer, End, Next]) {
        const html = renderToStaticMarkup(await Page());
        expect(html).toContain('tft-prismatic-tour.webp');
        expect(html).not.toContain('tft-arena.webp');
        expect(html).toContain('role="timer"');
      }
    } finally {
      Object.assign(set, original);
    }
  });

  it('does not treat an estimated deadline as an actual launch', async () => {
    vi.setSystemTime(Date.parse(set.endDate));
    const html = renderToStaticMarkup(await Next());
    expect(html).toContain('Estimated end reached');
    expect(html).toContain('100%');
    expect(html).not.toContain('Set ended');
    expect(html).not.toContain('Set 100');
  });

  it('separates a scheduled end from the next set launch', async () => {
    set.endDateEstimated = false;
    const html = renderToStaticMarkup(await Next());
    expect(html).toContain('is scheduled to end on March 9, 2027');
    expect(html).toContain('Scheduled end');
    expect(html).toContain('Set ends in');
    vi.setSystemTime(Date.parse(set.endDate));
    expect(renderToStaticMarkup(await End())).toContain('Set ended');
  });
});
