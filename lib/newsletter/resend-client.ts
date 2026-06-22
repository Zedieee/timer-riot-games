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

export async function syncContactToSegment(
  email: string,
  segmentIdOverride?: string
): Promise<void> {
  const resend = getResendClient();
  const segmentId = segmentIdOverride ?? getResendSegmentId();
  const topicId = getResendTopicId();

  const { error: createError } = await resend.contacts.create({
    email,
    unsubscribed: false,
  });

  if (createError) {
    const { error: updateError } = await resend.contacts.update({
      email,
      unsubscribed: false,
    });

    if (updateError) {
      throw new Error(
        `Failed to sync contact ${email}: ${updateError.message || createError.message}`
      );
    }
  }

  const { error: segmentError } = await resend.contacts.segments.add({
    email,
    segmentId,
  });

  if (segmentError && !segmentError.message?.toLowerCase().includes('already')) {
    throw new Error(`Failed to add ${email} to segment: ${segmentError.message}`);
  }

  if (topicId) {
    const { error: topicError } = await resend.contacts.topics.update({
      email,
      topics: [{ id: topicId, subscription: 'opt_in' }],
    });

    if (topicError) {
      throw new Error(`Failed to opt in ${email} to topic: ${topicError.message}`);
    }
  }
}

export async function syncContactsToSegment(emails: string[]): Promise<{
  synced: number;
  failed: string[];
}> {
  const failed: string[] = [];
  let synced = 0;

  for (const email of emails) {
    try {
      await syncContactToSegment(email);
      synced += 1;
    } catch (error) {
      console.error(`[Newsletter] Resend sync failed for ${email}:`, error);
      failed.push(email);
    }
  }

  return { synced, failed };
}

export async function unsubscribeResendContact(email: string): Promise<void> {
  const resend = getResendClient();
  const topicId = getResendTopicId();

  if (topicId) {
    const { error } = await resend.contacts.topics.update({
      email,
      topics: [{ id: topicId, subscription: 'opt_out' }],
    });

    if (!error) {
      return;
    }
  }

  const { error } = await resend.contacts.update({
    email,
    unsubscribed: true,
  });

  if (error) {
    throw new Error(error.message || 'Failed to unsubscribe contact in Resend');
  }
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

export async function sendSeasonReminderBroadcast(input: {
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

  const { error: sendError } = await resend.broadcasts.send(broadcast.id);

  if (sendError) {
    throw new Error(sendError.message || 'Failed to send broadcast');
  }

  return { broadcastId: broadcast.id };
}

/** Send a broadcast to a single address via a throwaway segment (does not touch the main list). */
export async function sendSeasonReminderTestBroadcast(input: {
  email: string;
  subject: string;
  html: string;
  name: string;
  previewText?: string;
}): Promise<{ broadcastId: string; segmentId: string }> {
  const resend = getResendClient();

  const { data: segment, error: segmentError } = await resend.segments.create({
    name: `test-preview-${new Date().toISOString().slice(0, 19)}`,
  });

  if (segmentError || !segment?.id) {
    throw new Error(segmentError?.message || 'Failed to create test segment');
  }

  await syncContactToSegment(input.email, segment.id);

  const { data: broadcast, error: createError } = await resend.broadcasts.create(
    buildBroadcastPayload({
      name: `[TEST] ${input.name}`,
      segmentId: segment.id,
      subject: input.subject,
      html: input.html,
      previewText: input.previewText,
    })
  );

  if (createError || !broadcast?.id) {
    throw new Error(createError?.message || 'Failed to create test broadcast');
  }

  const { error: sendError } = await resend.broadcasts.send(broadcast.id);

  if (sendError) {
    throw new Error(sendError.message || 'Failed to send test broadcast');
  }

  return { broadcastId: broadcast.id, segmentId: segment.id };
}
