import { describe, expect, it } from 'vitest';
import {
  buildLolSeasonFromWikiPages,
  parseAnnualCycleSeasonRefs,
  parseThematicSeasonInfobox,
  parseWikiDate,
  pickAnnualCycleYear,
  stripHtmlComments,
} from '../../lib/riot/wiki-annual-cycle';

const CYCLE_2026 = `
{{Annual cycle navigation|prev=2025 Annual Cycle}}
'''2026''' in [[League of Legends]] began on January 08, 2026.

The 2026 annual cycle is split into three seasons:
* Season 1 — {{ccib|For Demacia Crest icon.svg|For Demacia}}
* Season 2 — {{ccib|Pandemonium Crest icon.svg|Pandemonium}}
* Season 3 — {{ccib|Classic Crest icon.svg|Classic (Season 2026)|Classic}}
`;

const FOR_DEMACIA = `
{{Thematic Season infobox
  | cycle= [[2026 Annual Cycle]]
  | release= Act I: January 8th, 2026<hr style="border-color:var(--league-grey-2);">Act II: March 4th, 2026
  | end= April 29th, 2026
  | next-season= Pandemonium
}}
`;

const PANDEMONIUM = `
{{Thematic Season infobox
  | cycle= [[2026 Annual Cycle]]
  | release= Act I: April 29th, 2026<hr style="border-color:var(--league-grey-2);">Act II: June 10th, 2026
  | end= July 22nd, 2026
  | previous-season= For Demacia
  | next-season= Classic (Season 2026)
}}
`;

const CLASSIC = `
{{Thematic Season infobox
  | cycle= [[2026 Annual Cycle]]
  | release= Act I: July 29th, 2026<!--<hr>Act II: June 10th, 2026-->
  | end= <!--July 22nd, 2026-->
  | previous-season= Pandemonium
  | next-season= ???
}}
`;

describe('wiki-annual-cycle parsers', () => {
  it('parses wiki dates into Pacific midnight UTC', () => {
    // 2026-01-08 00:00 PST = 08:00 UTC
    expect(parseWikiDate('January 8th, 2026')?.toISOString()).toBe(
      '2026-01-08T08:00:00.000Z'
    );
    expect(parseWikiDate('April 29th, 2026')?.toISOString()).toBe(
      '2026-04-29T07:00:00.000Z'
    );
  });

  it('strips HTML comments so commented end dates are ignored', () => {
    const cleaned = stripHtmlComments('| end= <!--July 22nd, 2026-->');
    expect(cleaned).toBe('| end= ');
    expect(parseWikiDate(cleaned)).toBeNull();
  });

  it('extracts Season 1/2/3 refs from the Annual Cycle page', () => {
    const refs = parseAnnualCycleSeasonRefs(CYCLE_2026);
    expect(refs).toEqual([
      { splitNumber: 1, name: 'For Demacia', pageTitle: 'For Demacia' },
      { splitNumber: 2, name: 'Pandemonium', pageTitle: 'Pandemonium' },
      {
        splitNumber: 3,
        name: 'Classic',
        pageTitle: 'Classic (Season 2026)',
      },
    ]);
  });

  it('parses thematic season infobox start/end dates', () => {
    const demacia = parseThematicSeasonInfobox(FOR_DEMACIA)!;
    expect(demacia.startDate.toISOString()).toBe('2026-01-08T08:00:00.000Z');
    expect(demacia.endDate?.toISOString()).toBe('2026-04-29T07:00:00.000Z');

    const classic = parseThematicSeasonInfobox(CLASSIC)!;
    expect(classic.startDate.toISOString()).toBe('2026-07-29T07:00:00.000Z');
    expect(classic.endDate).toBeNull();
  });

  it('builds contiguous splits from Annual Cycle + season pages', () => {
    const refs = parseAnnualCycleSeasonRefs(CYCLE_2026);
    const season = buildLolSeasonFromWikiPages(2026, refs, {
      'For Demacia': parseThematicSeasonInfobox(FOR_DEMACIA)!,
      Pandemonium: parseThematicSeasonInfobox(PANDEMONIUM)!,
      'Classic (Season 2026)': parseThematicSeasonInfobox(CLASSIC)!,
    })!;

    expect(season.seasonName).toBe('Season 2026');
    expect(season.startDate).toBe('2026-01-08T08:00:00.000Z');
    // Last split has no wiki end → default Jan 8 next year (PST).
    expect(season.endDate).toBe('2027-01-08T08:00:00.000Z');

    expect(season.splits).toHaveLength(3);
    expect(season.splits[0]).toMatchObject({
      splitNumber: 1,
      splitName: 'For Demacia',
      startDate: '2026-01-08T08:00:00.000Z',
      // Chains to next split start (Apr 29), not the wiki end alone.
      endDate: '2026-04-29T07:00:00.000Z',
    });
    expect(season.splits[1]).toMatchObject({
      splitNumber: 2,
      splitName: 'Pandemonium',
      startDate: '2026-04-29T07:00:00.000Z',
      endDate: '2026-07-29T07:00:00.000Z',
    });
    expect(season.splits[2]).toMatchObject({
      splitNumber: 3,
      splitName: 'Classic',
      startDate: '2026-07-29T07:00:00.000Z',
      endDate: '2027-01-08T08:00:00.000Z',
    });
  });

  it('picks the active annual cycle year for now', () => {
    const season2026 = buildLolSeasonFromWikiPages(
      2026,
      parseAnnualCycleSeasonRefs(CYCLE_2026),
      {
        'For Demacia': parseThematicSeasonInfobox(FOR_DEMACIA)!,
        Pandemonium: parseThematicSeasonInfobox(PANDEMONIUM)!,
        'Classic (Season 2026)': parseThematicSeasonInfobox(CLASSIC)!,
      }
    )!;

    const picked = pickAnnualCycleYear(
      [{ year: 2026, season: season2026 }],
      new Date('2026-06-01T00:00:00.000Z')
    );
    expect(picked?.year).toBe(2026);
  });
});
