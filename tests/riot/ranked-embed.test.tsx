// @vitest-environment jsdom
import { act } from 'react';
import { hydrateRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import EmbedPage from '@/app/embed/page';
import EmbedLayout, { metadata } from '@/app/embed/layout';
import EmbedConfigPage from '@/app/embed/config/page';
import { getSeasonData } from '@/app/api/lib/getSeasonData';

vi.mock('@/app/api/lib/getSeasonData', () => ({ getSeasonData: vi.fn() }));
vi.mock('@/app/components/Navigation', () => ({ default: () => null }));

const fixture = {
  startDate: '2026-01-08T08:00:00Z',
  endDate: '2027-01-07T07:59:59Z',
  seasonName: 'Fictitious Ranked 2026',
  splits: [
    { splitNumber: 1, splitName: 'First', startDate: '2026-01-08T08:00:00Z', endDate: '2026-04-29T07:00:00Z' },
    { splitNumber: 2, splitName: 'Second', startDate: '2026-04-29T07:00:00Z', endDate: '2026-07-29T07:00:00Z' },
    { splitNumber: 3, splitName: 'Final', startDate: '2026-07-29T07:00:00Z', endDate: '2027-01-07T07:59:59Z' },
  ],
};
const network = vi.fn(() => { throw new Error('Unexpected network request'); });
let root: Root | undefined;

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2027-01-07T06:30:00Z'));
  vi.mocked(getSeasonData).mockClear().mockResolvedValue(fixture);
  network.mockClear();
  vi.stubGlobal('fetch', network);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
});
afterEach(() => {
  if (root) act(() => root?.unmount());
  root = undefined;
  document.body.replaceChildren();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  expect(network).not.toHaveBeenCalled();
});

async function getEmbed(searchParams: { transparent?: string; split?: string } = {}) {
  const child = await EmbedPage({ searchParams: Promise.resolve(searchParams) });
  return <EmbedLayout>{child}</EmbedLayout>;
}

describe('installed countdown embeds', () => {
  it.each([
    [undefined, false], ['0', false], ['false', false], ['1', true], ['true', true],
  ] as const)('keeps the current background for transparent=%s', async (value, transparent) => {
    const html = renderToStaticMarkup(await getEmbed({ transparent: value }));
    expect(html).toContain(transparent ? 'background: transparent !important' : 'background: #090B10 !important');
    expect(html).toContain('[data-site-announcement]');
    expect(html).not.toMatch(/<(html|head|body)\b/);
    expect(metadata.robots).toMatchObject({ index: false, follow: false });
  });

  it.each([
    ['1', '2026-04-29T06:59:59Z'],
    ['2', '2026-07-29T06:59:59Z'],
    ['current', '2026-07-29T06:59:59Z'],
  ] as const)('keeps the historical cutoff for split=%s', async (split, time) => {
    vi.setSystemTime(new Date(time));
    const html = renderToStaticMarkup(await getEmbed({ split }));
    document.body.innerHTML = html;
    expect(document.querySelector('[role=timer]')?.textContent).toBe('0D0H0M1S');
    expect(document.querySelector('[role=status]')).toBeNull();
  });

  it.each([undefined, '3', 'current', '99', 'invalid'])(
    'uses the NA season cutoff for the final or fallback target (%s)',
    async (split) => {
      document.body.innerHTML = renderToStaticMarkup(await getEmbed({ split }));
      // EUW and LAN have closed at this instant. NA still has 1h 29m 59s.
      expect(document.querySelector('[role=timer]')?.textContent).toBe('0D1H29M59S');
      expect(document.querySelector('[role=status]')).toBeNull();
    },
  );

  it('keeps the existing configurator preview and default iframe URL', () => {
    document.body.innerHTML = renderToStaticMarkup(<EmbedConfigPage />);
    const preview = document.querySelector('iframe');
    expect(preview?.getAttribute('src')).toMatch(/\/embed\?transparent=0&_t=0$/);
    expect(document.querySelector('code')?.textContent).toContain('/embed?transparent=0" width="600" height="400"');
  });

  it('hides the site banner inside the widget without affecting the loaded countdown', async () => {
    document.body.innerHTML = '<div data-site-announcement>Site news</div>' +
      renderToStaticMarkup(await getEmbed({ transparent: '1' }));
    const banner = document.querySelector('[data-site-announcement]')!;
    expect(getComputedStyle(banner).display).toBe('none');
    expect(document.querySelector('[role=timer]')?.textContent).toBe('0D1H29M59S');
  });

  it.each([[undefined, 'Season'], ['3', 'Split 3'], ['current', 'Split 3']] as const)(
    'hydrates and reaches closing and ended without a reload for split=%s',
    async (split, label) => {
      vi.setSystemTime(new Date('2027-01-07T07:58:59Z'));
      const content = await getEmbed({ split, transparent: '1' });
      const mount = document.createElement('div');
      mount.innerHTML = renderToString(content);
      document.body.append(mount);
      const onRecoverableError = vi.fn();
      await act(async () => { root = hydrateRoot(mount, content, { onRecoverableError }); });
      expect(mount.querySelector('[role=timer]')?.textContent).toBe('0D0H1M0S');
      await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
      expect(mount.querySelector('[role=status]')?.textContent).toBe(label + ' closing');
      await act(async () => { await vi.advanceTimersByTimeAsync(59_000); });
      expect(mount.querySelector('[role=timer]')?.textContent).toBe('0D0H0M0S');
      expect(mount.querySelector('[role=status]')?.textContent).toBe(label + ' ended');
      expect(getSeasonData).toHaveBeenCalledTimes(1);
      expect(onRecoverableError).not.toHaveBeenCalled();
      expect(vi.getTimerCount()).toBe(0);
    },
  );
});
