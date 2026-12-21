import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import LolCutoffPage, { generateMetadata as lolMetadata } from '@/app/(site)/lp-cutoff/[region]/[tier]/page';
import TftCutoffPage, { generateMetadata as tftMetadata } from '@/app/(site)/tft-lp-cutoff/[region]/[tier]/page';
import { getCutoffSnapshots } from '@/lib/cutoff/storage';
import { CUTOFF_REGIONS, CUTOFF_TIERS } from '@/lib/cutoff/config';
import { TFT_RANKED_QUEUE_TYPE } from '@/lib/decay/queues';

vi.mock('@/lib/cutoff/storage', () => ({ getCutoffSnapshots: vi.fn() }));
vi.mock('@/app/components/Navigation', () => ({ default: () => null }));
vi.mock('@/app/components/LpCutoffSelector', () => ({ default: () => null }));

const historical = { cutoffLp: 801, targetLp: null, playerCount: 2, capturedAt: '2026-06-25T00:00:00Z' };
const current = { cutoffLp: 800, targetLp: 801, playerCount: 2, capturedAt: '2026-06-29T00:00:00Z' };
const params = Promise.resolve({ region: 'na', tier: 'challenger' });

describe('cutoff pages', () => {
  for (const region of CUTOFF_REGIONS) {
    for (const tier of CUTOFF_TIERS) {
      it.each([
        ['lp-cutoff', LolCutoffPage, lolMetadata],
        ['tft-lp-cutoff', TftCutoffPage, tftMetadata],
      ] as const)('keeps the URL and ladder for %s/' + region + '/' + tier, async (path, Page, meta) => {
        const params = Promise.resolve({ region: region.toLowerCase(), tier });
        vi.mocked(getCutoffSnapshots).mockResolvedValueOnce({ status: 'empty', snapshots: [] });
        const html = renderToStaticMarkup(await Page({ params }));
        const tft = path === 'tft-lp-cutoff';
        expect(vi.mocked(getCutoffSnapshots).mock.lastCall).toEqual(tft
          ? [region, tier, 30, TFT_RANKED_QUEUE_TYPE] : [region, tier, 30]);
        expect(html).toContain('No cutoff readings yet');
        expect(html).not.toContain('0 LP');
        expect(html).toContain('/api/' + path + '?region=' + region + '&amp;tier=' + tier);
        const seo = await meta({ params });
        const canonical = 'https://endofseasontracker.com/' + path + '/' + region.toLowerCase() + '/' + tier;
        expect(seo.alternates?.canonical).toBe(canonical);
        expect(seo.openGraph?.url).toBe(canonical);
      });
    }
  }

  it('distinguishes a storage failure from an empty ladder', async () => {
    vi.mocked(getCutoffSnapshots).mockResolvedValueOnce({ snapshots: [], status: 'unavailable' });
    const html = renderToStaticMarkup(await TftCutoffPage({ params }));
    expect(html).toContain('Cutoff history is temporarily unavailable.');
    expect(html).not.toContain('Data is syncing');
  });

  it.each([[20, '+20 LP'], [-27, '-27 LP'], [0, 'No change']] as const)(
    'renders a comparable change of %i and the most recent time first', async (change, expected) => {
      const earlier = { ...current, capturedAt: '2026-06-27T00:00:00Z', cutoffLp: 800 - change, targetLp: 801 - change };
      vi.mocked(getCutoffSnapshots).mockResolvedValueOnce({ snapshots: [current, earlier], status: 'available' });
      const html = renderToStaticMarkup(await LolCutoffPage({ params }));
      expect(html).toContain(expected);
      expect(html).toContain('Compared with');
      expect(html).toContain('2026-06-29 00:00</th><td>800</td><td>801</td>');
      expect(html).not.toContain('NaN');
    }
  );

  it('reports the actual interval if the comparison is older than 48 hours', async () => {
    const earlier = { ...current, capturedAt: '2026-06-26T21:17:00Z' };
    vi.mocked(getCutoffSnapshots).mockResolvedValueOnce({ snapshots: [earlier, current], status: 'available' });
    const html = renderToStaticMarkup(await TftCutoffPage({ params }));
    expect(html).toContain('Change in 50h 43m');
    expect(html).not.toContain('48-hour change');
  });

  it('keeps all 1,440 half-hour readings accessible without rendering 1,440 rows at once', async () => {
    const snapshots = Array.from({ length: 1440 }, (_, i) => ({
      ...current, capturedAt: new Date(Date.parse(current.capturedAt) + i * 1800000).toISOString(),
    }));
    vi.mocked(getCutoffSnapshots).mockResolvedValueOnce({ snapshots, status: 'available' });
    const html = renderToStaticMarkup(await TftCutoffPage({ params }));
    expect(html).toContain('1440 readings');
    expect(html).toContain('1 / 120');
    expect(html.match(/scope="row"/g)).toHaveLength(12);
  });

  it.each([
    [LolCutoffPage, lolMetadata, '/lp-cutoff/na/challenger'],
    [TftCutoffPage, tftMetadata, '/tft-lp-cutoff/na/challenger'],
  ] as const)('renders cutoff and target independently on %s', async (page, metadata, path) => {
    vi.mocked(getCutoffSnapshots).mockResolvedValueOnce({ snapshots: [historical, current], status: 'available' });
    const html = renderToStaticMarkup(await page({ params }));

    expect(html).toContain('Estimated LP cutoff');
    expect(html).toMatch(/Estimated LP cutoff<\/dt><dd>800 <small>LP<\/small>/);
    expect(html).toMatch(/Target to beat<\/dt><dd>801 <small>LP<\/small>/);
    expect(html).toContain('801 LP would beat the latest estimated cutoff.');
    expect(html).toContain('historical readings recorded under earlier calculations');
    expect(html).toContain('48-hour change</dt><dd><small>Unavailable</small>');
    expect((await metadata({ params })).alternates?.canonical).toBe(`https://endofseasontracker.com${path}`);
  });

  it('labels a historical-only reading and leaves its target unavailable', async () => {
    vi.mocked(getCutoffSnapshots).mockResolvedValueOnce({ snapshots: [historical], status: 'available' });
    const html = renderToStaticMarkup(await LolCutoffPage({ params }));
    expect(html).toContain('Last recorded reading');
    expect(html).toContain('One reading available');
    expect(html).toContain('Target unavailable');
    expect(html).not.toContain('801 LP would beat');
  });
});
