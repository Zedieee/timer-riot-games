import { NextResponse } from 'next/server';
import { getResendTopicId } from '@/lib/newsletter/config';
import { getResendClient } from '@/lib/newsletter/resend-client';
import { recordNewsletterOptOut } from '@/lib/newsletter/subscriber-preferences';

type ContactEvent = {
  type?: string;
  created_at?: string;
  data?: { email?: string; unsubscribed?: boolean; topics?: unknown };
};

export async function POST(request: Request) {
  const secret = process.env.RESEND_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: 'Webhook not configured' }, { status: 503 });

  const id = request.headers.get('svix-id');
  const timestamp = request.headers.get('svix-timestamp');
  const signature = request.headers.get('svix-signature');
  if (!id || !timestamp || !signature) {
    return NextResponse.json({ error: 'Missing webhook signature' }, { status: 400 });
  }

  let event: ContactEvent | null;
  try {
    event = getResendClient().webhooks.verify({
      payload: await request.text(),
      headers: { id, timestamp, signature },
      webhookSecret: secret,
    }) as ContactEvent | null;
  } catch {
    return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 400 });
  }

  const topicId = getResendTopicId();
  const topics = event?.data?.topics;
  const globalOptOut = event?.type === 'contact.updated' && event.data?.unsubscribed === true;
  const topicOptOut = event?.type === 'contact.topics.updated' && topicId &&
    Array.isArray(topics) && topics.some((topic) =>
      topic?.id === topicId && topic?.subscription === 'opt_out'
    );
  if (!globalOptOut && !topicOptOut) return NextResponse.json({ received: true });

  const email = typeof event?.data?.email === 'string' ? event.data.email.trim().toLowerCase() : '';
  const occurredAt = typeof event?.created_at === 'string' ? new Date(event.created_at) : null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
      !occurredAt || !Number.isFinite(occurredAt.getTime())) {
    return NextResponse.json({ error: 'Invalid opt-out event' }, { status: 400 });
  }

  try {
    await recordNewsletterOptOut(email, occurredAt.toISOString());
    return NextResponse.json({ received: true });
  } catch {
    // A non-2xx response lets Resend retry without logging the address.
    return NextResponse.json({ error: 'Unable to persist opt-out' }, { status: 503 });
  }
}
