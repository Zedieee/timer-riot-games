import { absoluteUrl, SITE_NAME } from '@/lib/seo/site';

export function formatSeasonEndDate(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function buildReminderEmailHtml(input: {
  daysRemaining: number;
  seasonEndDate: string;
  seasonName: string;
}): string {
  const seasonEndLabel = formatSeasonEndDate(input.seasonEndDate);
  const year = new Date().getUTCFullYear();
  const siteUrl = absoluteUrl('/');
  const toolsUrl = absoluteUrl('/tools/rank-calculator');
  const iconUrl = absoluteUrl('/icon?236053707fb2842');

  return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
      body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; line-height: 1.6; color: #F0E6D2; background-color: #0A0E12; margin: 0; padding: 0; }
      .container { max-width: 600px; margin: 0 auto; padding: 40px 20px; }
      .header { text-align: center; margin-bottom: 40px; }
      .logo-text { font-size: 24px; font-weight: bold; color: #C8AA6E; margin-bottom: 10px; }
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
        <img src="${iconUrl}" alt="${SITE_NAME}" style="width: 64px; height: 64px; margin-bottom: 15px;" />
        <div class="logo-text">${SITE_NAME}</div>
      </div>

      <div class="content">
        <h1>${input.seasonName} ends in ${input.daysRemaining} ${input.daysRemaining === 1 ? 'day' : 'days'}</h1>

        <p class="highlight">Season ends on ${seasonEndLabel}</p>

        <p>Your subscribed reminder from LoL Season Timer — ranked season is ending soon.</p>

        <ul>
          <li><strong>Final deadline</strong> to reach your ranked goals</li>
          <li><strong>Ranked rewards</strong> will be distributed based on your final rank</li>
          <li><strong>Season resets</strong> coming — climb now before it's too late!</li>
          <li><strong>Victorious skin</strong> and other rewards at stake</li>
        </ul>

        <p>Use our free calculators to see exactly how many games you need to reach your goal:</p>

        <div class="cta">
          <a href="${toolsUrl}" class="button">Calculate Games Needed →</a>
        </div>

        <p style="text-align: center; margin-top: 30px;">
          <a href="${siteUrl}" style="color: #C8AA6E; text-decoration: none;">View Live Countdown Timer</a>
        </p>
      </div>

      <div class="footer">
        <p>You're receiving this because you subscribed to season end reminders at endofseasontracker.com</p>
        <p><a href="{{{RESEND_UNSUBSCRIBE_URL}}}">Unsubscribe</a></p>
        <p>© ${year} ${SITE_NAME} — Not affiliated with Riot Games</p>
      </div>
    </div>
  </body>
</html>`;
}

export function buildReminderSubject(input: {
  daysRemaining: number;
  seasonName: string;
}): string {
  const dayLabel = input.daysRemaining === 1 ? 'day' : 'days';
  return `${input.seasonName} ends in ${input.daysRemaining} ${dayLabel}`;
}

export function buildReminderPreviewText(input: {
  daysRemaining: number;
  seasonEndDate: string;
}): string {
  const seasonEndLabel = formatSeasonEndDate(input.seasonEndDate);
  return `Ranked season ends ${seasonEndLabel}. Check your countdown and rank calculator on endofseasontracker.com.`;
}
