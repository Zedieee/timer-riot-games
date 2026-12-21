// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { SiteThemeSwitch, SiteThemeSync } from '@/app/components/SiteTheme';
import { SelectField } from '@/app/design-system/controls';
import { THEME_STORAGE_KEY } from '@/lib/site-theme';

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.replaceChildren();
  delete document.documentElement.dataset.theme;
  delete document.documentElement.dataset.themePreference;
  localStorage.removeItem(THEME_STORAGE_KEY);
});

it('renders an accessible single-choice control with automatic mode by default', () => {
  document.body.innerHTML = renderToStaticMarkup(<SiteThemeSwitch />);
  const radios = [...document.querySelectorAll<HTMLInputElement>('input[type=radio]')];
  expect(document.querySelector('legend')?.textContent).toBe('Color theme');
  expect(radios.map(control => control.getAttribute('aria-label'))).toEqual([
    'Light theme', 'Use system theme', 'Dark theme',
  ]);
  expect(new Set(radios.map(control => control.name)).size).toBe(1);
  expect(radios.filter(control => control.checked).map(control => control.value)).toEqual(['system']);
});

it('saves manual choices and follows device changes only in automatic mode', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const media = Object.assign(new EventTarget(), { matches: false });
  vi.stubGlobal('matchMedia', () => media);
  const root = createRoot(document.body.appendChild(document.createElement('div')));
  const state = document.documentElement.dataset;
  function choose(value: string) {
    const radio = document.querySelector<HTMLInputElement>('input[value="' + value + '"]')!;
    act(() => radio.click());
    expect(radio.checked).toBe(true);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe(value);
  }
  try {
    act(() => root.render(<><SiteThemeSync /><SiteThemeSwitch /></>));
    choose('dark');
    expect(state.theme).toBe('dark');
    choose('light');
    media.matches = true;
    act(() => { media.dispatchEvent(new Event('change')); });
    expect(state.theme).toBe('light');
    choose('system');
    expect(state.theme).toBe('dark');
    media.matches = false;
    act(() => { media.dispatchEvent(new Event('change')); });
    expect(state.theme).toBe('light');
  } finally {
    act(() => root.unmount());
  }
});

it('keeps select labels, validation and the native form value', () => {
  document.body.innerHTML = renderToStaticMarkup(
    <form><SelectField name="region" label="Region" required error="Pick a region" defaultValue="">
      <option value="">Select</option><option value="EUW">EU West</option>
    </SelectField></form>
  );
  const select = document.querySelector('select')!;
  expect(select.labels[0].textContent).toContain('Region');
  expect(document.getElementById(select.getAttribute('aria-describedby')!)?.textContent).toBe('Pick a region');
  expect(select.validity.valueMissing).toBe(true);
  select.value = 'EUW';
  expect(new FormData(select.form!).get('region')).toBe('EUW');
});
