import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { Resend } from 'resend';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const resend = new Resend(process.env.RESEND_API_KEY);

export async function POST(request: Request) {
  try {
    // Verify secret key to prevent unauthorized access
    const { secret, daysRemaining } = await request.json();
    
    if (secret !== process.env.NEWSLETTER_SECRET) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get all active subscribers
    const { data: subscribers, error: fetchError } = await supabase
      .from('newsletter_subscribers')
      .select('email')
      .is('unsubscribed_at', null);

    if (fetchError || !subscribers || subscribers.length === 0) {
      return NextResponse.json(
        { error: 'No subscribers found', details: fetchError },
        { status: 400 }
      );
    }

    const emails = subscribers.map(s => s.email);
    const seasonEndDate = 'January 8, 2026';

    // Send emails in batches
    const batchSize = 100;
    const results = [];

    for (let i = 0; i < emails.length; i += batchSize) {
      const batch = emails.slice(i, i + batchSize);
      
      const { data, error } = await resend.emails.send({
        from: 'LoL Season Timer <noreply@endofseasontracker.com>',
        to: batch,
        subject: `⚠️ Only ${daysRemaining} days left in League Season 2025!`,
        html: `
          <!DOCTYPE html>
          <html>
            <head>
              <meta charset="utf-8">
              <style>
                body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; line-height: 1.6; color: #F0E6D2; background-color: #0A0E12; margin: 0; padding: 0; }
                .container { max-width: 600px; margin: 0 auto; padding: 40px 20px; }
                .header { text-align: center; margin-bottom: 40px; }
                .logo { font-size: 24px; font-weight: bold; color: #C8AA6E; margin-bottom: 10px; }
                .content { background: #111318; border: 1px solid rgba(200,170,110,0.2); border-radius: 12px; padding: 30px; }
                .warning { font-size: 48px; text-align: center; margin-bottom: 20px; }
                h1 { color: #F0E6D2; font-size: 28px; margin: 0 0 20px 0; text-align: center; }
                p { color: #A09B8C; margin: 15px 0; }
                .highlight { color: #C8AA6E; font-weight: bold; font-size: 20px; text-align: center; margin: 25px 0; }
                .cta { text-align: center; margin: 30px 0; }
                .button { display: inline-block; background: #C8AA6E; color: #000; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: bold; font-size: 16px; }
                .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid rgba(200,170,110,0.12); }
                .footer p { font-size: 12px; color: #5B5A56; margin: 5px 0; }
                .footer a { color: #C8AA6E; text-decoration: none; }
                ul { margin: 20px 0; padding-left: 20px; }
                li { color: #A09B8C; margin: 10px 0; }
              </style>
            </head>
            <body>
              <div class="container">
                <div class="header">
                  <div class="logo">LoL Season Timer</div>
                </div>
                
                <div class="content">
                  <div class="warning">⚠️</div>
                  <h1>Season 2025 is Almost Over!</h1>
                  
                  <p class="highlight">Only ${daysRemaining} days remaining until ${seasonEndDate}</p>
                  
                  <p>This is your reminder that League of Legends Season 2025 is ending soon. Here's what you need to know:</p>
                  
                  <ul>
                    <li><strong>Final deadline</strong> to reach your ranked goals</li>
                    <li><strong>Ranked rewards</strong> will be distributed based on your final rank</li>
                    <li><strong>Season resets</strong> coming - climb now before it's too late!</li>
                    <li><strong>Victorious skin</strong> and other rewards at stake</li>
                  </ul>
                  
                  <p>Use our free calculators to see exactly how many games you need to reach your goal:</p>
                  
                  <div class="cta">
                    <a href="https://endofseasontracker.com/tools/rank-calculator" class="button">Calculate Games Needed →</a>
                  </div>
                  
                  <p style="text-align: center; margin-top: 30px;">
                    <a href="https://endofseasontracker.com" style="color: #C8AA6E; text-decoration: none;">View Live Countdown Timer</a>
                  </p>
                </div>
                
                <div class="footer">
                  <p>You're receiving this because you subscribed to season end reminders at endofseasontracker.com</p>
                  <p><a href="https://endofseasontracker.com/unsubscribe?email={{email}}">Unsubscribe</a></p>
                  <p>© ${new Date().getFullYear()} LoL Season Timer - Not affiliated with Riot Games</p>
                </div>
              </div>
            </body>
          </html>
        `,
      });

      results.push({ batch: i / batchSize + 1, success: !error, data, error });
    }

    return NextResponse.json({
      success: true,
      message: `Sent reminders to ${emails.length} subscribers`,
      results,
    });

  } catch (error) {
    console.error('Send reminder error:', error);
    return NextResponse.json(
      { error: 'Failed to send reminders', details: error },
      { status: 500 }
    );
  }
}
