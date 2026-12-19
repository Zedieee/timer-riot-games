import { NextResponse } from 'next/server';
import { getSeasonData } from '../../lib/getSeasonData';
import { isCronAuthorized } from '@/lib/cron-auth';

import { getSeasonReminder, SEASON_REMINDER_LEAD_DAYS } from '@/lib/newsletter/season-reminder';

export async function GET(request: Request) {
  try {
    if (!isCronAuthorized(request)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const reminder = getSeasonReminder(await getSeasonData(), new Date());
    if (reminder.status !== 'ready') {
      return NextResponse.json({ success: true, mode: 'skipped', reason: reminder.status });
    }
    const { daysRemaining, seasonEndDate, seasonName } = reminder.content;
    if (!reminder.inSendWindow) {
      return NextResponse.json({
        success: true, mode: 'skipped', reason: 'outside-reminder-window',
        daysRemaining, reminderDays: [SEASON_REMINDER_LEAD_DAYS], seasonName, seasonEndDate,
      });
    }

    const secret = process.env.NEWSLETTER_SECRET;
    if (!secret) {
      return NextResponse.json({ error: 'Newsletter is not configured' }, { status: 503 });
    }
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://endofseasontracker.com';
    const response = await fetch(baseUrl + '/api/newsletter/send-reminder', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret, expectedSeasonEndDate: seasonEndDate }),
    });

    const result = await response.json();
    if (!response.ok) {
      console.error('Newsletter reminder request failed:', response.status);
      return NextResponse.json({ error: 'Failed to send reminder' }, { status: 500 });
    }
    if (result.mode === 'skipped') return NextResponse.json(result);

    return NextResponse.json({
      success: true, message: 'Newsletter broadcast sent',
      daysRemaining, matchedDay: SEASON_REMINDER_LEAD_DAYS, seasonName, seasonEndDate, result,
    });
  } catch (error) {
    console.error('Newsletter check error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
