import { createHmac, timingSafeEqual } from 'crypto';
import { absoluteUrl } from '@/lib/seo/site';

function getUnsubscribeSecret(): string {
  const secret = process.env.NEWSLETTER_SECRET;
  if (!secret) {
    throw new Error('NEWSLETTER_SECRET is not configured');
  }
  return secret;
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function createUnsubscribeToken(email: string): string {
  const normalized = normalizeEmail(email);
  return createHmac('sha256', getUnsubscribeSecret())
    .update(`unsubscribe:${normalized}`)
    .digest('hex');
}

export function verifyUnsubscribeToken(email: string, token: string): boolean {
  if (!email || !token || typeof token !== 'string') {
    return false;
  }

  const expected = createUnsubscribeToken(email);

  try {
    const expectedBuffer = Buffer.from(expected, 'hex');
    const tokenBuffer = Buffer.from(token, 'hex');

    if (expectedBuffer.length !== tokenBuffer.length) {
      return false;
    }

    return timingSafeEqual(expectedBuffer, tokenBuffer);
  } catch {
    return false;
  }
}

export function buildUnsubscribeUrl(email: string): string {
  const normalized = normalizeEmail(email);
  const token = createUnsubscribeToken(normalized);
  const params = new URLSearchParams({
    email: normalized,
    token,
  });

  return absoluteUrl(`/unsubscribe?${params.toString()}`);
}

export function maskEmail(email: string): string {
  const [localPart, domain] = email.split('@');
  if (!localPart || !domain) {
    return email;
  }

  if (localPart.length <= 2) {
    return `${localPart[0] ?? '*'}***@${domain}`;
  }

  return `${localPart.slice(0, 2)}***@${domain}`;
}
