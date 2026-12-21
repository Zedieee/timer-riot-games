import { afterEach, expect, it, vi } from 'vitest';
import DesignReviewLayout from '@/app/design-review/layout';

afterEach(() => vi.unstubAllEnvs());

it.each(['production', 'preview', undefined])('hides design reviews on %s builds', (target) => {
  vi.stubEnv('NODE_ENV', 'production');
  vi.stubEnv('VERCEL_TARGET_ENV', target);
  expect(() => DesignReviewLayout({ children: 'preview' })).toThrow(/404/);
});

it('allows the staging target on a compiled build', () => {
  vi.stubEnv('NODE_ENV', 'production');
  vi.stubEnv('VERCEL_TARGET_ENV', 'staging');
  expect(DesignReviewLayout({ children: 'preview' })).toBe('preview');
});

it('allows local development without requiring a Vercel project', () => {
  vi.stubEnv('NODE_ENV', 'development');
  vi.stubEnv('VERCEL_ENV', undefined);
  vi.stubEnv('VERCEL_TARGET_ENV', undefined);
  expect(DesignReviewLayout({ children: 'preview' })).toBe('preview');
});
