export type ThemePreference = 'light' | 'dark' | 'system';

export const THEME_STORAGE_KEY = 'endofseasontracker:theme';
export const SYSTEM_THEME_QUERY = '(prefers-color-scheme: dark)';
export const THEME_CHANGE_EVENT = 'endofseasontracker:theme-change';
export const THEME_CHROME_COLORS = { dark: '#090B10', light: '#f4f5f7' } as const;

export function parseThemePreference(value: string | null | undefined): ThemePreference {
  return value === 'light' || value === 'dark' ? value : 'system';
}

// This runs in the head so the first paint can use the stored preference.
export const THEME_BOOT_SCRIPT = `(() => {
  let preference = 'system';
  try {
    const saved = localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});
    if (saved === 'light' || saved === 'dark') preference = saved;
  } catch {}
  const root = document.documentElement;
  root.dataset.themePreference = preference;
  const theme = preference === 'system'
    ? (matchMedia(${JSON.stringify(SYSTEM_THEME_QUERY)}).matches ? 'dark' : 'light')
    : preference;
  root.dataset.theme = theme;
  document.getElementById('site-theme-color')?.setAttribute('content', ${JSON.stringify(THEME_CHROME_COLORS)}[theme]);
})();`;
