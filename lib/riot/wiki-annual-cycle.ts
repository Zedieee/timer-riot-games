import { pacificWallTimeToUtc } from './pacific-time';
import type { LolSeason, LolSplit } from './lol-schedule';

const WIKI_API =
  'https://wiki.leagueoflegends.com/en-us/api.php';
const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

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

export interface AnnualCycleSeasonRef {
  splitNumber: number;
  /** Display name, e.g. "For Demacia" */
  name: string;
  /** Wiki page title used for the API, e.g. "Classic (Season 2026)" */
  pageTitle: string;
}

export interface ThematicSeasonDates {
  /** Act I start (Pacific midnight → UTC). */
  startDate: Date;
  /** Explicit wiki end date when present (may be absent for the current/latest season). */
  endDate: Date | null;
}

/**
 * Build the wiki page title for a given annual cycle year.
 * Pattern stays stable year over year: `{year}_Annual_Cycle`.
 */
export function annualCyclePageTitle(year: number): string {
  return `${year}_Annual_Cycle`;
}

export function annualCyclePageUrl(year: number): string {
  return `https://wiki.leagueoflegends.com/en-us/${year}_Annual_Cycle`;
}

/** Strip HTML comments so commented-out `| end=` values do not parse as real dates. */
export function stripHtmlComments(text: string): string {
  return text.replace(/<!--[\s\S]*?-->/g, '');
}

/**
 * Parse dates like "January 8th, 2026" / "April 29, 2026" into a Pacific-midnight UTC Date.
 */
export function parseWikiDate(label: string): Date | null {
  const cleaned = label
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const match = cleaned.match(
    /\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})\b/i
  );
  if (!match) {
    return null;
  }

  const month = MONTHS[match[1].toLowerCase()];
  const day = Number(match[2]);
  const year = Number(match[3]);
  if (month == null || !Number.isFinite(day) || !Number.isFinite(year)) {
    return null;
  }

  return pacificWallTimeToUtc(year, month, day);
}

/**
 * Extract Season 1/2/3 links + names from an Annual Cycle wikitext page.
 */
export function parseAnnualCycleSeasonRefs(wikitext: string): AnnualCycleSeasonRef[] {
  const refs: AnnualCycleSeasonRef[] = [];
  const re =
    /\*\s*Season\s+(\d+)\s*[—–-]\s*\{\{ccib\|[^|]+\|([^}|]+)(?:\|([^}]+))?\}\}/gi;

  for (const match of wikitext.matchAll(re)) {
    const splitNumber = Number(match[1]);
    const pageTitle = match[2].trim();
    const display = (match[3] ?? pageTitle).trim();
    if (!Number.isFinite(splitNumber) || !pageTitle) {
      continue;
    }
    refs.push({
      splitNumber,
      name: display,
      pageTitle,
    });
  }

  return refs.sort((a, b) => a.splitNumber - b.splitNumber);
}

/**
 * Parse `| release=` / `| end=` from a Thematic Season infobox.
 * Uses the first Act I date in `release` as the season/split start.
 */
export function parseThematicSeasonInfobox(wikitext: string): ThematicSeasonDates | null {
  const text = stripHtmlComments(wikitext);

  const releaseMatch = text.match(/\|\s*release\s*=\s*([^\n|]+)/i);
  if (!releaseMatch) {
    return null;
  }

  // Prefer "Act I: <date>", otherwise take the first date in the release line.
  const actI =
    releaseMatch[1].match(
      /Act\s*I\s*:\s*([^<\n]+)/i
    )?.[1] ?? releaseMatch[1];
  const startDate = parseWikiDate(actI);
  if (!startDate) {
    return null;
  }

  const endMatch = text.match(/\|\s*end\s*=\s*([^\n|]+)/i);
  const endDate = endMatch ? parseWikiDate(endMatch[1]) : null;

  return { startDate, endDate };
}

export async function fetchWikiWikitext(pageTitle: string): Promise<string | null> {
  const url = new URL(WIKI_API);
  url.searchParams.set('action', 'parse');
  url.searchParams.set('page', pageTitle);
  url.searchParams.set('prop', 'wikitext');
  url.searchParams.set('format', 'json');

  const raw = await fetchWikiJson(url.toString());
  if (raw == null) {
    return null;
  }

  let data: {
    error?: { code?: string; info?: string };
    parse?: { wikitext?: { ['*']?: string } };
  };
  try {
    data = JSON.parse(raw) as typeof data;
  } catch {
    throw new Error(`Wiki API returned non-JSON for "${pageTitle}"`);
  }

  if (data.error?.code === 'missingtitle') {
    return null;
  }
  if (data.error) {
    throw new Error(
      `Wiki API error for "${pageTitle}": ${data.error.info ?? data.error.code}`
    );
  }

  const wikitext = data.parse?.wikitext?.['*'];
  return typeof wikitext === 'string' ? wikitext : null;
}

/**
 * Cloudflare often challenges Node's undici `fetch` (`cf-mitigated: challenge`)
 * while allowing curl from the same host. Try fetch first, then curl.
 */
async function fetchWikiJson(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'application/json,text/plain,*/*',
        'Accept-Language': 'en-US,en;q=0.9',
        Referer: 'https://wiki.leagueoflegends.com/en-us/',
      },
      cache: 'no-store',
    });

    if (response.status === 404) {
      return null;
    }

    if (response.ok) {
      return await response.text();
    }

    // 403 from CF challenge → fall through to curl.
    if (response.status !== 403) {
      throw new Error(`Wiki API HTTP ${response.status}`);
    }
  } catch (error) {
    // Network / parse errors: still try curl before giving up.
    console.warn('⚠️ Wiki fetch() failed, trying curl fallback:', error);
  }

  return fetchWikiJsonViaCurl(url);
}

async function fetchWikiJsonViaCurl(url: string): Promise<string | null> {
  try {
    const { execFile } = await import('node:child_process');
    const { promisify } = await import('node:util');
    const execFileAsync = promisify(execFile);

    const { stdout } = await execFileAsync(
      'curl',
      [
        '-sL',
        '--max-time',
        '20',
        '-A',
        USER_AGENT,
        '-H',
        'Accept: application/json',
        '-H',
        'Accept-Language: en-US,en;q=0.9',
        '-H',
        'Referer: https://wiki.leagueoflegends.com/en-us/',
        url,
      ],
      { maxBuffer: 5_000_000, encoding: 'utf8' }
    );

    const text = typeof stdout === 'string' ? stdout.trim() : '';
    if (!text) {
      return null;
    }
    // CF challenge HTML would not start with '{'
    if (!text.startsWith('{')) {
      throw new Error('curl fallback received non-JSON (likely blocked)');
    }
    return text;
  } catch (error) {
    throw new Error(
      `Wiki curl fallback failed: ${error instanceof Error ? error.message : String(error)}`
    );
  }
}

function defaultCycleEnd(year: number): Date {
  // Ranked years historically reset around January 8 of the following year.
  return pacificWallTimeToUtc(year + 1, 0, 8);
}

/**
 * Build a LolSeason from wiki Annual Cycle + linked Thematic Season pages.
 * Split ends chain to the next split's start when available so the countdown stays contiguous.
 */
export function buildLolSeasonFromWikiPages(
  year: number,
  refs: AnnualCycleSeasonRef[],
  datesByPage: Record<string, ThematicSeasonDates>
): LolSeason | null {
  if (refs.length === 0) {
    return null;
  }

  const splits: LolSplit[] = [];

  for (let i = 0; i < refs.length; i += 1) {
    const ref = refs[i];
    const dates = datesByPage[ref.pageTitle];
    if (!dates) {
      continue;
    }

    const nextRef = refs[i + 1];
    const nextDates = nextRef ? datesByPage[nextRef.pageTitle] : undefined;
    const end =
      nextDates?.startDate ??
      dates.endDate ??
      (i === refs.length - 1 ? defaultCycleEnd(year) : null);

    if (!end) {
      continue;
    }

    splits.push({
      splitNumber: ref.splitNumber,
      splitName: ref.name,
      startDate: dates.startDate.toISOString(),
      endDate: end.toISOString(),
    });
  }

  if (splits.length === 0) {
    return null;
  }

  return {
    startDate: splits[0].startDate,
    endDate: splits[splits.length - 1].endDate,
    seasonName: `Season ${year}`,
    splits,
  };
}

/**
 * Pick which annual-cycle year to use for `now`:
 * prefer the cycle that currently contains `now`, else the upcoming one, else the latest known.
 */
export function pickAnnualCycleYear(
  candidates: Array<{ year: number; season: LolSeason }>,
  now: Date
): { year: number; season: LolSeason } | null {
  if (candidates.length === 0) {
    return null;
  }

  const sorted = [...candidates].sort((a, b) => a.year - b.year);

  for (const candidate of sorted) {
    const start = new Date(candidate.season.startDate);
    const end = new Date(candidate.season.endDate);
    if (now >= start && now < end) {
      return candidate;
    }
  }

  for (const candidate of sorted) {
    if (now < new Date(candidate.season.startDate)) {
      return candidate;
    }
  }

  return sorted[sorted.length - 1];
}

/**
 * Fetch `{year}_Annual_Cycle` (+ linked season pages) for nearby years and
 * return the active LolSeason. Returns null if the wiki has nothing usable.
 */
export async function fetchLolSeasonFromWiki(
  now: Date = new Date(),
  fetchWikitext: (pageTitle: string) => Promise<string | null> = fetchWikiWikitext
): Promise<{ year: number; season: LolSeason; sourceUrl: string } | null> {
  const baseYear = now.getUTCFullYear();
  const yearsToTry = [baseYear - 1, baseYear, baseYear + 1];
  const candidates: Array<{ year: number; season: LolSeason }> = [];

  for (const year of yearsToTry) {
    try {
      const cycleTitle = annualCyclePageTitle(year);
      const cycleText = await fetchWikitext(cycleTitle);
      if (!cycleText) {
        continue;
      }

      const refs = parseAnnualCycleSeasonRefs(cycleText);
      if (refs.length === 0) {
        continue;
      }

      const datesByPage: Record<string, ThematicSeasonDates> = {};
      for (const ref of refs) {
        try {
          const seasonText = await fetchWikitext(ref.pageTitle);
          if (!seasonText) {
            continue;
          }
          const dates = parseThematicSeasonInfobox(seasonText);
          if (dates) {
            datesByPage[ref.pageTitle] = dates;
          }
        } catch (error) {
          console.warn(`⚠️ Wiki season page failed (${ref.pageTitle}):`, error);
        }
      }

      const season = buildLolSeasonFromWikiPages(year, refs, datesByPage);
      if (season) {
        candidates.push({ year, season });
      }
    } catch (error) {
      console.warn(`⚠️ Wiki Annual Cycle failed for ${year}:`, error);
    }
  }

  const picked = pickAnnualCycleYear(candidates, now);
  if (!picked) {
    return null;
  }

  return {
    year: picked.year,
    season: picked.season,
    sourceUrl: annualCyclePageUrl(picked.year),
  };
}
