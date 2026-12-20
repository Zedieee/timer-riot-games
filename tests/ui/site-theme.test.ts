import { runInNewContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';
import { parseThemePreference, SYSTEM_THEME_QUERY, THEME_BOOT_SCRIPT, THEME_STORAGE_KEY } from '@/lib/site-theme';

function loadTheme(stored: string | null, systemDark: boolean) {
  const matchMedia = vi.fn(() => ({ matches: systemDark }));
  const dataset = {};
  const setAttribute = vi.fn();
  const getItem = vi.fn(() => stored);
  const document = { documentElement: { dataset }, getElementById: () => ({ setAttribute }) };
  runInNewContext(THEME_BOOT_SCRIPT, { document, localStorage: { getItem }, matchMedia });
  return { dataset, getItem, matchMedia, setAttribute };
}

describe('initial site theme', () => {
  it.each([
    ['light', true, 'light', 'light'],
    ['dark', false, 'dark', 'dark'],
    ['system', true, 'system', 'dark'],
    [null, false, 'system', 'light'],
    ['obsolete', true, 'system', 'dark'],
  ] as const)('resolves stored %s when the system dark preference is %s', (stored, systemDark, preference, theme) => {
    const result = loadTheme(stored, systemDark);
    expect(result.dataset).toEqual({ themePreference: preference, theme });
    expect(result.getItem).toHaveBeenCalledWith(THEME_STORAGE_KEY);
    if (preference === 'system') expect(result.matchMedia).toHaveBeenCalledWith(SYSTEM_THEME_QUERY);
    expect(result.setAttribute).toHaveBeenCalledWith('content', theme === 'dark' ? '#090B10' : '#f4f5f7');
  });

  it('uses the system when storage cannot be read', () => {
    const dataset = {};
    runInNewContext(THEME_BOOT_SCRIPT, {
      document: { documentElement: { dataset }, getElementById: () => null },
      get localStorage() { throw new Error('Storage unavailable'); },
      matchMedia: () => ({ matches: false }),
    });
    expect(dataset).toEqual({ themePreference: 'system', theme: 'light' });
  });

  it('normalizes unknown cross-tab values to system', () => {
    expect(parseThemePreference('system')).toBe('system');
    expect(parseThemePreference('unknown')).toBe('system');
    expect(parseThemePreference(null)).toBe('system');
  });
});
