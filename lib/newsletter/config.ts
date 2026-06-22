export const DEFAULT_NEWSLETTER_FROM =
  'LoL Season Timer <newsletter@endofseasontracker.com>';

export function getNewsletterFrom(): string {
  return process.env.RESEND_FROM || DEFAULT_NEWSLETTER_FROM;
}

export function getNewsletterReplyTo(): string | undefined {
  const value = process.env.RESEND_REPLY_TO || process.env.NEWSLETTER_REPLY_TO;
  const trimmed = value?.trim();
  return trimmed || undefined;
}

export function getResendSegmentId(): string {
  const id = process.env.RESEND_SEGMENT_ID;
  if (!id) {
    throw new Error('RESEND_SEGMENT_ID is not configured');
  }
  return id;
}

export function getResendTopicId(): string | undefined {
  return process.env.RESEND_TOPIC_ID || undefined;
}
