import {
  getRanked2026Schedule, isRanked2026, RANKED_2026_CALENDAR, RANKED_2026_REFERENCE_END, RANKED_REGIONS,
} from '@/lib/riot/ranked-calendar';
import { wallTimeToUtc } from '@/lib/riot/pacific-time';

export const SEASON_REMINDER_LEAD_DAYS = 7;
const reference = getRanked2026Schedule();
const { localDate, earliestLocalCutoff, masterLockMinutesBeforeEnd } = RANKED_2026_CALENDAR;
const { year, month, day } = localDate;
const DAY_MS = 86_400_000;
const dateParts = new Intl.DateTimeFormat('en-US', {
  timeZone: reference.timeZone, year: 'numeric', month: 'numeric', day: 'numeric',
});

// Stop before the earliest possible Master+ cutoff across the supported servers.
const stopAt = Math.min(...RANKED_REGIONS.map((region) => {
  const { closingStartsAt } = getRanked2026Schedule(region);
  return closingStartsAt.getTime() - masterLockMinutesBeforeEnd * 60_000;
}));

const reminderDay = new Date(Date.UTC(year, month - 1, day - SEASON_REMINDER_LEAD_DAYS));
const sendAfter = wallTimeToUtc(
  reference.timeZone, reminderDay.getUTCFullYear(), reminderDay.getUTCMonth(), reminderDay.getUTCDate(), 0, 0
).getTime();
reminderDay.setUTCDate(reminderDay.getUTCDate() + 1);
const sendBefore = wallTimeToUtc(
  reference.timeZone, reminderDay.getUTCFullYear(), reminderDay.getUTCMonth(), reminderDay.getUTCDate(), 0, 0
).getTime();

export function isRanked2026ReminderDate(endDate: string) {
  return Date.parse(endDate) === Date.parse(RANKED_2026_REFERENCE_END);
}

export function getSeasonReminder(season: { startDate: string; endDate: string }, now: Date) {
  if (!isRanked2026(season) || !isRanked2026ReminderDate(season.endDate)) {
    return { status: 'unverified-cutoff' } as const;
  }
  if (now.getTime() >= stopAt) {
    return { status: 'cutoff-started' } as const;
  }

  const parts = dateParts.formatToParts(now);
  const yearToday = Number(parts.find((part) => part.type === 'year')?.value);
  const monthToday = Number(parts.find((part) => part.type === 'month')?.value);
  const dayToday = Number(parts.find((part) => part.type === 'day')?.value);
  const daysRemaining = (Date.UTC(year, month - 1, day) -
    Date.UTC(yearToday, monthToday - 1, dayToday)) / DAY_MS;

  return {
    status: 'ready',
    rankedYear: reference.rankedYear,
    inSendWindow: now.getTime() >= sendAfter && now.getTime() < sendBefore,
    content: {
      seasonName: `Ranked ${reference.rankedYear}`,
      seasonEndDate: RANKED_2026_REFERENCE_END,
      daysRemaining,
    },
  } as const;
}

export const RANKED_REMINDER_TIME_LABEL = new Intl.DateTimeFormat('en-US', {
  timeZone: 'UTC', hour: 'numeric', minute: '2-digit',
}).format(new Date(Date.UTC(year, month - 1, day, earliestLocalCutoff.hour, earliestLocalCutoff.minute)));

export const RANKED_REMINDER_MASTER_NOTE = `Master+ rankings lock ${masterLockMinutesBeforeEnd} minutes earlier.`;
