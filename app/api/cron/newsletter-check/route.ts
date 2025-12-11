import { NextResponse } from 'next/server';
import { getSeasonData } from '../../lib/getSeasonData';

export async function GET(request: Request) {
  try {
    // Verify cron secret
    const authHeader = request.headers.get('authorization');
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get season end date
    const { endDate } = await getSeasonData();
    const seasonEnd = new Date(endDate);
    const now = new Date();
    
    // Calculate days remaining
    const daysRemaining = Math.ceil((seasonEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

    console.log(`[Newsletter Check] Days remaining: ${daysRemaining}`);

    // Only send email when exactly 7 days remain (with 1 day tolerance)
    if (daysRemaining === 7 || daysRemaining === 8) {
      console.log('🔔 Triggering newsletter send - 1 week warning!');

      // Call the send-reminder endpoint
      const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://endofseasontracker.com';
      const response = await fetch(`${baseUrl}/api/newsletter/send-reminder`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          secret: process.env.NEWSLETTER_SECRET,
          daysRemaining: 7,
        }),
      });

      const result = await response.json();

      if (response.ok) {
        console.log('✅ Newsletter sent successfully:', result);
        return NextResponse.json({
          success: true,
          message: `Newsletter sent to subscribers (${daysRemaining} days remaining)`,
          result,
        });
      } else {
        console.error('❌ Failed to send newsletter:', result);
        return NextResponse.json(
          { error: 'Failed to send newsletter', details: result },
          { status: 500 }
        );
      }
    }

    // Not time to send yet
    return NextResponse.json({
      success: true,
      message: `No email sent - ${daysRemaining} days remaining (will send at 7 days)`,
      daysRemaining,
    });

  } catch (error) {
    console.error('Newsletter check error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error },
      { status: 500 }
    );
  }
}
