// @vitest-environment jsdom
import { act } from 'react';
import { hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import SiteFooter from '@/app/components/SiteFooter';

const route = vi.hoisted(() => ({ path: '/' }));
vi.mock('next/navigation', () => ({ usePathname: () => route.path }));
vi.mock('next/script', () => ({ default: () => null }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

it.each(['/', '/index'])('hydrates the public footer with server path %s and keeps donations on home', async path => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubEnv('NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY', 'fixture-only');
  route.path = path;
  const node = document.body.appendChild(document.createElement('div'));
  const footer = () => <SiteFooter year={2026} />;
  node.innerHTML = renderToString(footer());
  const support = node.querySelector('a[href*="ko-fi.com"]');
  const countries = () => [...node.querySelectorAll('button')].map(button => button.getAttribute('aria-label'));
  expect(support).toBeTruthy();
  const onRecoverableError = vi.fn();
  let root: Root | undefined;
  try {
    route.path = '/';
    await act(async () => { root = hydrateRoot(node, footer(), { onRecoverableError }); });
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(node.querySelector('a[href*="ko-fi.com"]')).toBe(support);
    expect(countries()).toEqual(['Mexico', 'United States']);
    route.path = '/tools';
    await act(async () => root?.render(footer()));
    expect(countries()).toEqual([]);
    route.path = '/';
    await act(async () => root?.render(footer()));
    expect(countries()).toEqual(['Mexico', 'United States']);
  } finally {
    await act(async () => root?.unmount());
  }
});
