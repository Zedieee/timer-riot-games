import { absoluteUrl, SITE_NAME } from '@/lib/seo/site';
import { getNewsletterReplyTo } from './config';
import { RANKED_REMINDER_MASTER_NOTE, RANKED_REMINDER_TIME_LABEL, isRanked2026ReminderDate } from './season-reminder';
import { getRanked2026Schedule } from '@/lib/riot/ranked-calendar';

const referenceTimeZone = getRanked2026Schedule().timeZone;

export function formatSeasonEndDate(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: isRanked2026ReminderDate(isoDate) ? referenceTimeZone : 'UTC',
  });
}

export function buildReminderEmailHtml(input: {
  daysRemaining: number;
  seasonEndDate: string;
  seasonName: string;
  unsubscribeUrl?: string;
}): string {
  const seasonEndLabel = formatSeasonEndDate(input.seasonEndDate);
  const year = new Date().getUTCFullYear();
  const siteUrl = absoluteUrl('/');
  const toolsUrl = absoluteUrl('/tools/rank-calculator');
  const iconUrl = absoluteUrl('/icon?236053707fb2842');
  const replyTo = getNewsletterReplyTo();
  const isVerifiedRankedCutoff = isRanked2026ReminderDate(input.seasonEndDate);
  const unsubscribeHref = input.unsubscribeUrl ?? '{{{RESEND_UNSUBSCRIBE_URL}}}';

  const checklist = [
    'Reach your ranked goal before the deadline',
    'Check the season’s ranked reward requirements',
    'Plan your last push with our free calculators',
  ]
    .map(
      (item) => `
        <tr>
          <td style="padding: 0 0 12px 0; vertical-align: top; width: 22px; color: #C8AA6E; font-size: 16px; line-height: 24px;">✓</td>
          <td style="padding: 0 0 12px 0; color: #D4C4A8; font-size: 15px; line-height: 24px;">${item}</td>
        </tr>`
    )
    .join('');

  const replyBlock = replyTo
    ? `
        <p style="margin: 0 0 8px 0; font-size: 13px; line-height: 20px; color: #8A8578;">
          Questions? Reply to this email or write to
          <a href="mailto:${replyTo}" style="color: #C8AA6E; text-decoration: underline;">${replyTo}</a>.
        </p>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="color-scheme" content="dark">
    <meta name="supported-color-schemes" content="dark">
    <title>${input.seasonName} reminder</title>
  </head>
  <body style="margin: 0; padding: 0; background-color: #0A0E12; -webkit-text-size-adjust: 100%;">
    <div style="display: none; max-height: 0; overflow: hidden; opacity: 0; color: transparent;">
      ${buildReminderPreviewText(input)}
    </div>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #0A0E12; margin: 0; padding: 0;">
      <tr>
        <td align="center" style="padding: 32px 16px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 560px; width: 100%;">
            <tr>
              <td align="center" style="padding: 0 0 24px 0;">
                <img src="${iconUrl}" alt="${SITE_NAME}" width="56" height="56" style="display: block; border: 0; border-radius: 14px;" />
              </td>
            </tr>
            <tr>
              <td align="center" style="padding: 0 0 8px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 13px; letter-spacing: 0.14em; text-transform: uppercase; color: #C8AA6E;">
                Season Reminder
              </td>
            </tr>
            <tr>
              <td align="center" style="padding: 0 0 24px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 24px; font-weight: 700; line-height: 32px; color: #F0E6D2;">
                ${SITE_NAME}
              </td>
            </tr>

            <tr>
              <td style="background: linear-gradient(180deg, #151922 0%, #111318 100%); border: 1px solid #3A3428; border-radius: 16px; overflow: hidden;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                  <tr>
                    <td style="height: 4px; background-color: #C8AA6E; font-size: 0; line-height: 0;">&nbsp;</td>
                  </tr>
                  <tr>
                    <td style="padding: 32px 28px 8px 28px; text-align: center; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 22px; font-weight: 700; line-height: 30px; color: #F0E6D2;">
                      ${input.seasonName}
                    </td>
                  </tr>
                  <tr>
                    <td style="padding: 0 28px 24px 28px; text-align: center; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 15px; line-height: 24px; color: #A09B8C;">
                      Season ends on <span style="color: #E8DCC4; font-weight: 600;">${seasonEndLabel}</span>
                      ${isVerifiedRankedCutoff
                        ? `<br />${RANKED_REMINDER_TIME_LABEL} in your server’s local time.
                           <br />${RANKED_REMINDER_MASTER_NOTE}`
                        : "(UTC)"}
                    </td>
                  </tr>
                  <tr>
                    <td style="padding: 0 28px 8px 28px;">
                      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                        ${checklist}
                      </table>
                    </td>
                  </tr>
                  <tr>
                    <td align="center" style="padding: 8px 28px 28px 28px;">
                      <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                        <tr>
                          <td align="center" bgcolor="#C8AA6E" style="border-radius: 10px; background-color: #C8AA6E;">
                            <a href="${toolsUrl}" target="_blank" style="display: inline-block; padding: 14px 28px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 15px; font-weight: 700; line-height: 20px; color: #111111; text-decoration: none; border-radius: 10px;">
                              Open Rank Calculator
                            </a>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                  <tr>
                    <td align="center" style="padding: 0 28px 28px 28px;">
                      <a href="${siteUrl}" target="_blank" style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 14px; line-height: 20px; color: #C8AA6E; text-decoration: underline;">
                        View live countdown
                      </a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <tr>
              <td style="padding: 24px 8px 0 8px; text-align: center; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
                ${replyBlock}
                <p style="margin: 0 0 8px 0; font-size: 12px; line-height: 18px; color: #6B665C;">
                  You subscribed to season reminders at endofseasontracker.com.
                </p>
                <p style="margin: 0 0 8px 0; font-size: 12px; line-height: 18px;">
                  <a href="${unsubscribeHref}" style="color: #C8AA6E; text-decoration: underline;">Unsubscribe</a>
                </p>
                <p style="margin: 0; font-size: 11px; line-height: 16px; color: #5B5A56;">
                  © ${year} ${SITE_NAME} · Not affiliated with Riot Games
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export function buildReminderSubject(input: {
  seasonName: string;
  seasonEndDate: string;
}): string {
  const date = formatSeasonEndDate(input.seasonEndDate);
  const zone = isRanked2026ReminderDate(input.seasonEndDate) ? 'server local date' : 'UTC';
  return `${input.seasonName} ends ${date} (${zone})`;
}

export function buildReminderPreviewText(input: { seasonEndDate: string }): string {
  const date = formatSeasonEndDate(input.seasonEndDate);
  if (isRanked2026ReminderDate(input.seasonEndDate)) {
    return `Season ends ${date} at ${RANKED_REMINDER_TIME_LABEL} server local time. ${RANKED_REMINDER_MASTER_NOTE}`;
  }
  return `Season ends ${date} (UTC). View the countdown on endofseasontracker.com.`;
}
