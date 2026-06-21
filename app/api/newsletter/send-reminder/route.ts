import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import { getSeasonData } from '@/app/api/lib/getSeasonData';
import {
  buildReminderEmailHtml,
  buildReminderSubject,
} from '@/lib/newsletter/email-template';
import {
  sendSeasonReminderBroadcast,
  syncContactsToSegment,
} from '@/lib/newsletter/resend-client';

export async function POST(request: Request) {
  try {
    const { secret, daysRemaining: daysOverride } = await request.json();

    if (secret !== process.env.NEWSLETTER_SECRET) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const supabase = getSupabaseAdmin();

    const { data: subscribers, error: fetchError } = await supabase
      .from('newsletter_subscribers')
      .select('email')
      .is('unsubscribed_at', null);

    if (fetchError) {
      return NextResponse.json(
        { error: 'Failed to load subscribers', details: fetchError },
        { status: 500 }
      );
    }

    if (!subscribers || subscribers.length === 0) {
      return NextResponse.json({ error: 'No subscribers found' }, { status: 400 });
    }

    const emails = subscribers.map((subscriber) => subscriber.email);
    const season = await getSeasonData();

    const seasonEnd = new Date(season.endDate);
    const now = new Date();
    const computedDays = Math.max(
      0,
      Math.ceil((seasonEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    );
    const daysRemaining =
      typeof daysOverride === 'number' && daysOverride > 0 ? daysOverride : computedDays;

    const syncResult = await syncContactsToSegment(emails);

    const subject = buildReminderSubject({
      daysRemaining,
      seasonName: season.seasonName,
    });
    const html = buildReminderEmailHtml({
      daysRemaining,
      seasonEndDate: season.endDate,
      seasonName: season.seasonName,
    });

    const broadcast = await sendSeasonReminderBroadcast({
      name: `Season reminder — ${daysRemaining} days left (${new Date().toISOString().slice(0, 10)})`,
      subject,
      html,
    });

    return NextResponse.json({
      success: true,
      message: `Broadcast sent to ${emails.length} subscribers`,
      broadcastId: broadcast.broadcastId,
      stats: {
        subscribers: emails.length,
        resendSynced: syncResult.synced,
        resendSyncFailed: syncResult.failed.length,
        daysRemaining,
        seasonName: season.seasonName,
        seasonEndDate: season.endDate,
      },
      ...(syncResult.failed.length > 0 ? { failedSyncEmails: syncResult.failed } : {}),
    });
  } catch (error) {
    console.error('Send reminder error:', error);
    return NextResponse.json(
      {
        error: 'Failed to send reminders',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
