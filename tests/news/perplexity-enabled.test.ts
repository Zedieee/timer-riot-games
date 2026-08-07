import { describe, expect, it, afterEach } from 'vitest';
import { isNewsPerplexityEnabled } from '../../lib/news/perplexity-enabled';

describe('isNewsPerplexityEnabled', () => {
  const original = process.env.NEWS_PERPLEXITY_ENABLED;

  afterEach(() => {
    if (original === undefined) {
      delete process.env.NEWS_PERPLEXITY_ENABLED;
    } else {
      process.env.NEWS_PERPLEXITY_ENABLED = original;
    }
  });

  it('is off by default', () => {
    delete process.env.NEWS_PERPLEXITY_ENABLED;
    expect(isNewsPerplexityEnabled()).toBe(false);
  });

  it('is off for any value other than true', () => {
    process.env.NEWS_PERPLEXITY_ENABLED = 'false';
    expect(isNewsPerplexityEnabled()).toBe(false);
    process.env.NEWS_PERPLEXITY_ENABLED = '1';
    expect(isNewsPerplexityEnabled()).toBe(false);
  });

  it('is on only when explicitly true', () => {
    process.env.NEWS_PERPLEXITY_ENABLED = 'true';
    expect(isNewsPerplexityEnabled()).toBe(true);
  });
});
