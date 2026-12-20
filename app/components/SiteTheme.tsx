'use client';

import { useEffect, useSyncExternalStore } from 'react';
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

export function SiteThemeSelect() {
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
    <select
      aria-label="Color theme"
      className="rounded-lg border border-site-control bg-site-surface px-2 text-sm text-site-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-site-accent [min-height:var(--size-control)]"
      value={preference}
      onChange={(event) => selectTheme(event.target.value)}
    >
      <option value="system">Auto</option>
      <option value="light">Light</option>
      <option value="dark">Dark</option>
    </select>
  );
}
