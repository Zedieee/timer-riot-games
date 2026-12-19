import { Resend } from 'resend';
import {
  getNewsletterFrom,
  getNewsletterReplyTo,
  getResendSegmentId,
  getResendTopicId,
} from './config';

let resendClient: Resend | null = null;

export function getResendClient(): Resend {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error('RESEND_API_KEY is not configured');
  }

  if (!resendClient) {
    resendClient = new Resend(apiKey);
  }

  return resendClient;
}

export class NewsletterContactSuppressedError extends Error {}

// This is the only path that may opt a contact in. Call after an explicit website signup.
export async function subscribeResendContact(email: string): Promise<void> {
  const resend = getResendClient();
  const segmentId = getResendSegmentId();
  const topicId = getResendTopicId();
  const { data: contact, error: lookupError } = await resend.contacts.get({ email });
  if (lookupError?.statusCode === 404) {
    const { error } = await resend.contacts.create({ email });
    if (error) throw new Error('Unable to create newsletter contact');
  } else if (lookupError || !contact) {
    throw new Error('Unable to check newsletter contact');
  } else if (contact.unsubscribed) {
    if (topicId) throw new NewsletterContactSuppressedError('Account-wide opt-out is active');
    const { error } = await resend.contacts.update({ email, unsubscribed: false });
    if (error) throw new Error('Unable to restore newsletter contact');
  }

  const { error: segmentError } = await resend.contacts.segments.add({ email, segmentId });
  if (segmentError && !segmentError.message?.toLowerCase().includes('already')) {
    throw new Error('Unable to add newsletter contact to segment');
  }

  if (topicId) {
    const { error } = await resend.contacts.topics.update({
      email, topics: [{ id: topicId, subscription: 'opt_in' }],
    });
    if (error) throw new Error('Unable to opt contact into newsletter topic');
  }
}

export async function reconcileNewsletterSegment(preferences: {
  listActiveEmails: () => Promise<string[]>;
  getSubscriberState: (email: string) => Promise<'active' | 'opted-out' | 'missing'>;
  recordOptOut: (email: string, observedAt: string) => Promise<void>;
}) {
  const resend = getResendClient();
  const segmentId = getResendSegmentId();
  const observedAt = new Date().toISOString();
  const contacts = new Map<string, { email: string; unsubscribed: boolean }>();
  let after: string | undefined;
  const cursors = new Set<string>();

  for (;;) {
    const { data, error } = await resend.contacts.list({ segmentId, limit: 100, ...(after ? { after } : {}) });
    if (error || !data) throw new Error('Unable to verify the newsletter segment');
    for (const contact of data.data) {
      contacts.set(contact.id, { email: contact.email.toLowerCase(), unsubscribed: contact.unsubscribed });
    }

    if (!data.has_more) break;
    const next = data.data.at(-1)?.id;
    if (!next || cursors.has(next)) throw new Error('Newsletter segment pagination did not advance');
    cursors.add(next);
    after = next;
  }

  // Read the local preferences after pagination, as close as possible to dispatch.
  const active = new Set((await preferences.listActiveEmails()).map((email) => email.toLowerCase()));
  const removals = new Map<string, { email: string; unsubscribed: boolean }>();
  const observedOptOuts = new Set<string>();
  for (const [contactId, contact] of contacts) {
    if (!active.has(contact.email) || contact.unsubscribed) removals.set(contactId, contact);
    if (contact.unsubscribed && active.has(contact.email)) observedOptOuts.add(contact.email);
  }
  for (const email of observedOptOuts) {
    await preferences.recordOptOut(email, observedAt);
  }

  let removed = 0;
  for (const [contactId, contact] of removals) {
    if (!contact.unsubscribed) {
      const current = await preferences.getSubscriberState(contact.email);
      if (current === 'active') continue;
      if (current === 'opted-out') await unsubscribeResendContact(contact.email);
    }
    const { error } = await resend.contacts.segments.remove({ contactId, segmentId });
    if (error && error.statusCode !== 404) {
      throw new Error('Unable to remove a suppressed contact from the newsletter segment');
    }
    removed++;
  }
  return { eligible: contacts.size - removed, removed };
}

export async function unsubscribeResendContact(email: string): Promise<void> {
  const resend = getResendClient();
  const topicId = getResendTopicId();
  const { error } = topicId
    ? await resend.contacts.topics.update({ email, topics: [{ id: topicId, subscription: 'opt_out' }] })
    : await resend.contacts.update({ email, unsubscribed: true });

  if (error && error.statusCode !== 404) throw new Error('Unable to apply opt-out in Resend');
}

function buildBroadcastPayload(input: {
  name: string;
  segmentId: string;
  subject: string;
  html: string;
  previewText?: string;
}) {
  const replyTo = getNewsletterReplyTo();
  const topicId = getResendTopicId();

  return {
    name: input.name,
    segmentId: input.segmentId,
    ...(topicId ? { topicId } : {}),
    from: getNewsletterFrom(),
    ...(replyTo ? { replyTo } : {}),
    ...(input.previewText ? { previewText: input.previewText } : {}),
    subject: input.subject,
    html: input.html,
  };
}

export async function createSeasonReminderDraft(input: {
  subject: string;
  html: string;
  name: string;
  previewText?: string;
}): Promise<{ broadcastId: string }> {
  const resend = getResendClient();
  const segmentId = getResendSegmentId();

  const { data: broadcast, error: createError } = await resend.broadcasts.create(
    buildBroadcastPayload({
      name: input.name,
      segmentId,
      subject: input.subject,
      html: input.html,
      previewText: input.previewText,
    })
  );

  if (createError || !broadcast?.id) {
    throw new Error(createError?.message || 'Failed to create broadcast');
  }

  return { broadcastId: broadcast.id };
}

export async function sendSeasonReminderBroadcast(broadcastId: string): Promise<void> {
  const resend = getResendClient();
  const { error: sendError } = await resend.broadcasts.send(broadcastId);

  if (sendError) {
    throw new Error(sendError.message || 'Failed to send broadcast');
  }
}

export async function isSeasonReminderBroadcastAccepted(broadcastId: string): Promise<boolean> {
  const { data, error } = await getResendClient().broadcasts.get(broadcastId);
  if (error || !data) throw new Error(error?.message || 'Failed to verify broadcast status');
  return ['queued', 'sending', 'scheduled', 'sent'].includes(data.status);
}

/** Send a preview to one address without creating segments or broadcasts. */
export async function sendSeasonReminderTestEmail(input: {
  email: string;
  subject: string;
  html: string;
}): Promise<{ emailId: string }> {
  const resend = getResendClient();
  const replyTo = getNewsletterReplyTo();

  const { data, error } = await resend.emails.send({
    from: getNewsletterFrom(),
    to: input.email,
    ...(replyTo ? { replyTo } : {}),
    subject: input.subject,
    html: input.html,
  });

  if (error || !data?.id) {
    throw new Error(error?.message || 'Failed to send test email');
  }

  return { emailId: data.id };
}
