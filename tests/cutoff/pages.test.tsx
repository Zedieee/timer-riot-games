import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import LolCutoffPage, { generateMetadata as lolMetadata } from '@/app/(site)/lp-cutoff/[region]/[tier]/page';
import TftCutoffPage, { generateMetadata as tftMetadata } from '@/app/(site)/tft-lp-cutoff/[region]/[tier]/page';
import { getCutoffSnapshots } from '@/lib/cutoff/storage';

vi.mock('@/lib/cutoff/storage', () => ({ getCutoffSnapshots: vi.fn() }));
vi.mock('@/app/components/Navigation', () => ({ default: () => null }));
vi.mock('@/app/components/LpCutoffSelector', () => ({ default: () => null }));

const historical = { cutoffLp: 801, targetLp: null, playerCount: 2, capturedAt: '2026-06-25T00:00:00Z' };
const current = { cutoffLp: 800, targetLp: 801, playerCount: 2, capturedAt: '2026-06-29T00:00:00Z' };
const params = Promise.resolve({ region: 'na', tier: 'challenger' });

describe('cutoff pages', () => {
  it.each([
    [LolCutoffPage, lolMetadata, '/lp-cutoff/na/challenger'],
    [TftCutoffPage, tftMetadata, '/tft-lp-cutoff/na/challenger'],
  ] as const)('renders cutoff and target independently on %s', async (page, metadata, path) => {
    vi.mocked(getCutoffSnapshots).mockResolvedValueOnce({ snapshots: [historical, current], status: 'available' });
    const html = renderToStaticMarkup(await page({ params }));

    expect(html).toContain('Estimated LP cutoff');
    expect(html).toContain('800 LP');
    expect(html).toContain('Target to beat the cutoff: 801 LP');
    expect(html).toContain('801 LP would beat the latest estimated cutoff.');
    expect(html).toContain('historical readings recorded under earlier calculations');
    expect(html).not.toContain('LP since 48 hours ago');
    expect((await metadata({ params })).alternates?.canonical).toBe(`https://endofseasontracker.com${path}`);
  });

  it('labels a historical-only reading and leaves its target unavailable', async () => {
    vi.mocked(getCutoffSnapshots).mockResolvedValueOnce({ snapshots: [historical], status: 'available' });
    const html = renderToStaticMarkup(await LolCutoffPage({ params }));
    expect(html).toContain('Last recorded reading');
    expect(html).toContain('Target unavailable');
    expect(html).not.toContain('801 LP would beat');
  });
});
