import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { isServerAuthorized } from '@/lib/server-auth';
import { getSeasonData } from '@/app/api/lib/getSeasonData';
import {
  buildReminderEmailHtml,
  buildReminderPreviewText,
  buildReminderSubject,
} from '@/lib/newsletter/email-template';
import {
  sendSeasonReminderBroadcast,
  sendSeasonReminderTestEmail,
  syncContactsToSegment,
} from '@/lib/newsletter/resend-client';
import { getSeasonReminder, isRanked2026ReminderDate } from '@/lib/newsletter/season-reminder';
import { buildUnsubscribeUrl } from '@/lib/newsletter/unsubscribe-token';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getAllowedTestEmails(): Set<string> {
  const fromEnv = process.env.NEWSLETTER_TEST_EMAILS ?? '';
  return new Set(
    fromEnv
      .split(',')
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean)
  );
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    if (!isServerAuthorized(request, process.env.NEWSLETTER_SECRET, body?.secret)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }
    const { expectedSeasonEndDate, testEmail } = body;
    const now = new Date();
    const reminder = getSeasonReminder(await getSeasonData(), now);
    if (reminder.status !== 'ready') {
      return NextResponse.json({ success: true, mode: 'skipped', reason: reminder.status });
    }
    if (expectedSeasonEndDate !== undefined &&
        (typeof expectedSeasonEndDate !== 'string' || !isRanked2026ReminderDate(expectedSeasonEndDate))) {
      return NextResponse.json({ success: true, mode: 'skipped', reason: 'cutoff-mismatch' });
    }
    if (!testEmail && !reminder.inSendWindow) {
      return NextResponse.json({ success: true, mode: 'skipped', reason: 'outside-reminder-window' });
    }

    const content = reminder.content;
    const { daysRemaining, seasonEndDate, seasonName } = content;
    const subject = buildReminderSubject(content);
    const previewText = buildReminderPreviewText(content);
    const broadcastName = `Ranked ${reminder.rankedYear} closing reminder (${now.toISOString().slice(0, 10)})`;
    const productionHtml = buildReminderEmailHtml(content);

    if (testEmail) {
      const normalizedTestEmail = String(testEmail).trim().toLowerCase();

      if (!EMAIL_REGEX.test(normalizedTestEmail)) {
        return NextResponse.json({ error: 'Invalid test email format' }, { status: 400 });
      }

      const allowed = getAllowedTestEmails();
      if (allowed.size > 0 && !allowed.has(normalizedTestEmail)) {
        return NextResponse.json(
          {
            error: 'Test email not in NEWSLETTER_TEST_EMAILS allowlist',
          },
          { status: 403 }
        );
      }

      const testHtml = buildReminderEmailHtml({
        ...content,
        unsubscribeUrl: buildUnsubscribeUrl(normalizedTestEmail),
      });

      const testResult = await sendSeasonReminderTestEmail({
        email: normalizedTestEmail,
        subject: `[TEST] ${subject}`,
        html: testHtml,
      });

      return NextResponse.json({
        success: true,
        mode: 'test',
        delivery: 'transactional',
        message: `Test email sent only to ${normalizedTestEmail}`,
        emailId: testResult.emailId,
        stats: {
          recipients: 1,
          daysRemaining,
          seasonName,
          seasonEndDate,
        },
      });
    }

    const supabase = getSupabaseAdmin();

    const { data: subscribers, error: fetchError } = await supabase
      .from('newsletter_subscribers')
      .select('email')
      .is('unsubscribed_at', null);

    if (fetchError) {
      return NextResponse.json(
        { error: 'Failed to load subscribers' },
        { status: 500 }
      );
    }

    if (!subscribers || subscribers.length === 0) {
      return NextResponse.json({ error: 'No subscribers found' }, { status: 400 });
    }

    const emails = subscribers.map((subscriber) => subscriber.email);
    const syncResult = await syncContactsToSegment(emails);

    const broadcast = await sendSeasonReminderBroadcast({
      name: broadcastName,
      subject,
      html: productionHtml,
      previewText,
    });

    return NextResponse.json({
      success: true,
      mode: 'production',
      message: `Broadcast sent to ${emails.length} subscribers`,
      broadcastId: broadcast.broadcastId,
      stats: {
        subscribers: emails.length,
        resendSynced: syncResult.synced,
        resendSyncFailed: syncResult.failed.length,
        daysRemaining,
        seasonName,
        seasonEndDate,
      },
    });
  } catch {
    console.error('Failed to send season reminders');
    return NextResponse.json(
      {
        error: 'Failed to send reminders',
      },
      { status: 500 }
    );
  }
}
