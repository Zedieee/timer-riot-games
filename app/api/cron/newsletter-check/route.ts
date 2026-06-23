import { NextResponse } from 'next/server';
import { getSeasonData } from '../../lib/getSeasonData';
import { isCronAuthorized } from '@/lib/cron-auth';

const REMINDER_DAYS = [30, 14, 7, 3, 1] as const;

export async function GET(request: Request) {
  try {
    if (!isCronAuthorized(request)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const url = new URL(request.url);
    const forceSend = url.searchParams.get('force') === 'true';

    const { endDate, seasonName } = await getSeasonData();
    const seasonEnd = new Date(endDate);
    const now = new Date();
    const daysRemaining = Math.ceil(
      (seasonEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
    );

    console.log(`[Newsletter Check] ${seasonName} — ${daysRemaining} days remaining`);

    const shouldSend =
      forceSend || REMINDER_DAYS.some((day) => daysRemaining === day || daysRemaining === day + 1);

    if (!shouldSend) {
      return NextResponse.json({
        success: true,
        message: `No email sent — ${daysRemaining} days remaining`,
        daysRemaining,
        reminderDays: REMINDER_DAYS,
        seasonName,
        seasonEndDate: endDate,
      });
    }

    const matchedDay =
      REMINDER_DAYS.find((day) => daysRemaining === day || daysRemaining === day + 1) ??
      daysRemaining;

    console.log(`🔔 Triggering newsletter broadcast (${matchedDay}-day reminder)`);

    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://endofseasontracker.com';
    const response = await fetch(`${baseUrl}/api/newsletter/send-reminder`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        secret: process.env.NEWSLETTER_SECRET,
        daysRemaining: matchedDay,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      console.error('❌ Failed to send newsletter:', result);
      return NextResponse.json(
        { error: 'Failed to send newsletter', details: result },
        { status: 500 }
      );
    }

    console.log('✅ Newsletter broadcast sent:', result);

    return NextResponse.json({
      success: true,
      message: `Newsletter broadcast sent (${matchedDay}-day reminder)`,
      daysRemaining,
      matchedDay,
      seasonName,
      seasonEndDate: endDate,
      result,
    });
  } catch (error) {
    console.error('Newsletter check error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error },
      { status: 500 }
    );
  }
}
