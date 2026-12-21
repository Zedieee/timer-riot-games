'use client';

import { useEffect, useId, useSyncExternalStore } from 'react';
import styles from './SiteTheme.module.css';
import {
  parseThemePreference,
  SYSTEM_THEME_QUERY,
  THEME_CHANGE_EVENT,
  THEME_CHROME_COLORS,
  THEME_STORAGE_KEY,
  type ThemePreference,
} from '@/lib/site-theme';

function currentPreference() {
  return parseThemePreference(document.documentElement.dataset.themePreference);
}

function applyPreference(preference: ThemePreference, prefersDark: boolean) {
  const root = document.documentElement;
  const theme = preference === 'system' ? (prefersDark ? 'dark' : 'light') : preference;
  document.getElementById('site-theme-color')?.setAttribute('content', THEME_CHROME_COLORS[theme]);
  if (root.dataset.themePreference === preference && root.dataset.theme === theme) return;

  root.dataset.themePreference = preference;
  root.dataset.theme = theme;
  window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
}

function subscribe(listener: () => void) {
  window.addEventListener(THEME_CHANGE_EVENT, listener);
  return () => window.removeEventListener(THEME_CHANGE_EVENT, listener);
}

function serverPreference(): ThemePreference {
  return 'system';
}

export function SiteThemeSync() {
  useEffect(() => {
    const system = window.matchMedia(SYSTEM_THEME_QUERY);
    const syncSystem = () => applyPreference(currentPreference(), system.matches);
    const syncStorage = (event: StorageEvent) => {
      if (event.key !== THEME_STORAGE_KEY && event.key !== null) return;
      try {
        if (event.storageArea !== window.localStorage) return;
      } catch {
        return;
      }
      applyPreference(parseThemePreference(event.newValue), system.matches);
    };

    syncSystem();
    system.addEventListener('change', syncSystem);
    window.addEventListener('storage', syncStorage);
    return () => {
      system.removeEventListener('change', syncSystem);
      window.removeEventListener('storage', syncStorage);
    };
  }, []);

  return null;
}

const themes = [
  {
    value: 'light', label: 'Light theme',
    icon: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" /></>,
  },
  {
    value: 'system', label: 'Use system theme',
    icon: <><rect x="2.5" y="4" width="19" height="13" rx="2.5" /><path d="M12 17v3m-4 0h8" /></>,
  },
  {
    value: 'dark', label: 'Dark theme',
    icon: <path d="M20.8 14.4A9.2 9.2 0 0 1 9.6 3.2a9.1 9.1 0 1 0 11.2 11.2Z" />,
  },
] as const;

export function SiteThemeSwitch() {
  const name = useId();
  const preference = useSyncExternalStore(subscribe, currentPreference, serverPreference);

  function selectTheme(value: string) {
    const next = parseThemePreference(value);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Keep the selection for this page if browser storage is unavailable.
    }
    applyPreference(next, window.matchMedia(SYSTEM_THEME_QUERY).matches);
  }

  return (
    <fieldset className={styles.switch}>
      <legend className="sr-only">Color theme</legend>
      {themes.map(({ value, label, icon }) => (
        <label key={value} title={label} data-mode={value}>
          <input type="radio" name={name} value={value} checked={preference === value}
            aria-label={label} onChange={() => selectTheme(value)} />
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"
            fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            {icon}
          </svg>
        </label>
      ))}
    </fieldset>
  );
}
