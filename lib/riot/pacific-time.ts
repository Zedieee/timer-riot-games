const PACIFIC_TIME_ZONE = 'America/Los_Angeles';

function getTimeZoneOffsetMs(timeZone: string, date: Date): number {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const parts = formatter.formatToParts(date);
  const map: Record<string, number> = {};
  for (const part of parts) {
    if (part.type !== 'literal') {
      map[part.type] = Number(part.value);
    }
  }

  const asUtc = Date.UTC(
    map.year,
    map.month - 1,
    map.day,
    map.hour === 24 ? 0 : map.hour,
    map.minute,
    map.second
  );

  return asUtc - date.getTime();
}

/**
 * Convert a wall-clock time in Pacific Time to the equivalent UTC instant,
 * accounting for PST/PDT via the Intl timezone database.
 */
export function pacificWallTimeToUtc(
  year: number,
  monthIndex: number,
  day: number,
  hour = 0,
  minute = 0
): Date {
  return wallTimeToUtc(PACIFIC_TIME_ZONE, year, monthIndex, day, hour, minute);
}

export function wallTimeToUtc(
  timeZone: string,
  year: number,
  monthIndex: number,
  day: number,
  hour: number,
  minute: number,
  second = 0
): Date {
  const utcGuess = Date.UTC(year, monthIndex, day, hour, minute, second);
  const offset = getTimeZoneOffsetMs(timeZone, new Date(utcGuess));
  return new Date(utcGuess - offset);
}
