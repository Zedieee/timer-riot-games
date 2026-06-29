import * as cheerio from 'cheerio';
import { pacificWallTimeToUtc } from './pacific-time';

export interface PatchEntry {
  /** Raw patch identifier, e.g. "26.01" or "TFT16.2". */
  patchId: string;
  /** Human label from the table, e.g. "January 8, 2026". */
  dateLabel: string;
  /** Patch date as an ISO UTC string (midnight Pacific Time). */
  date: string;
}

const MONTHS: Record<string, number> = {
  january: 0,
  february: 1,
  march: 2,
  april: 3,
  may: 4,
  june: 5,
  july: 6,
  august: 7,
  september: 8,
  october: 9,
  november: 10,
  december: 11,
};

/** Parse a label like "January 8, 2026 (Thursday)" into a UTC Date at midnight PT. */
export function parsePacificDateLabel(label: string): Date | null {
  const cleaned = label.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
  const match = cleaned.match(/([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})/);

  if (!match) {
    return null;
  }

  const monthIndex = MONTHS[match[1].toLowerCase()];
  if (monthIndex === undefined) {
    return null;
  }

  const day = Number(match[2]);
  const year = Number(match[3]);

  if (!Number.isInteger(day) || !Number.isInteger(year)) {
    return null;
  }

  return pacificWallTimeToUtc(year, monthIndex, day);
}

/**
 * Parse the patch schedule HTML table (LoL or TFT) into a list of patch
 * entries sorted chronologically. Rows without a parseable date are skipped.
 */
export function parsePatchTable(html: string): PatchEntry[] {
  const $ = cheerio.load(html);
  const entries: PatchEntry[] = [];

  $('tr').each((_, row) => {
    const cells = $(row).find('td');
    if (cells.length < 2) {
      return;
    }

    const patchId = $(cells[0]).text().replace(/\s+/g, ' ').trim();
    const dateLabel = $(cells[1]).text().replace(/\s+/g, ' ').trim();

    if (!patchId || !dateLabel) {
      return;
    }

    const date = parsePacificDateLabel(dateLabel);
    if (!date) {
      return;
    }

    entries.push({ patchId, dateLabel, date: date.toISOString() });
  });

  entries.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  return entries;
}
