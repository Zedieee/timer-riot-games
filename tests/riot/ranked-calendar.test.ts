import { describe, expect, it } from 'vitest';
import {
  getRanked2026Schedule,
  getRanked2026Status,
  type RankedRegion,
} from '../../lib/riot/ranked-calendar';

const cases = [
  {
    region: 'NA',
    platform: 'NA1',
    timeZone: 'America/Los_Angeles',
    end: '2027-01-07T07:59:59.000Z',
    closing: '2027-01-07T07:59:00.000Z',
    masterLock: '2027-01-07T07:44:59.000Z',
  },
  {
    region: 'LAN',
    platform: 'LA1',
    timeZone: 'America/Mexico_City',
    end: '2027-01-07T05:59:59.000Z',
    closing: '2027-01-07T05:59:00.000Z',
    masterLock: '2027-01-07T05:44:59.000Z',
  },
  {
    region: 'EUW',
    platform: 'EUW1',
    timeZone: 'Europe/London',
    end: '2027-01-06T23:59:59.000Z',
    closing: '2027-01-06T23:59:00.000Z',
    masterLock: '2027-01-06T23:44:59.000Z',
  },
] as const;

describe.each(cases)('Ranked 2026 in $region', ({ region, platform, timeZone, end, closing, masterLock }) => {
  const schedule = getRanked2026Schedule(region);

  it('resolves the server-local date into independent UTC deadlines', () => {
    expect(schedule).toMatchObject({
      rankedYear: 2026,
      finalSplit: 3,
      region,
      platform,
      timeZone,
      rankedEndsAt: new Date(end),
      closingStartsAt: new Date(closing),
      masterLockAt: new Date(masterLock),
      queuesReopenAt: null,
      rankResetAt: null,
    });
  });

  it('changes Master+ status at its cutoff while the general season remains open', () => {
    const cutoff = Date.parse(masterLock);
    expect(getRanked2026Status(schedule, new Date(cutoff - 1))).toEqual({
      phase: 'before-close',
      masterPlusLocked: false,
    });
    for (const time of [cutoff, cutoff + 1]) {
      expect(getRanked2026Status(schedule, new Date(time))).toEqual({
        phase: 'before-close',
        masterPlusLocked: true,
      });
    }
  });

  it('accounts for both published cutoff times at the closing boundaries', () => {
    const start = Date.parse(closing);
    const finish = Date.parse(end);
    expect(getRanked2026Status(schedule, new Date(start - 1)).phase).toBe('before-close');
    expect(getRanked2026Status(schedule, new Date(start)).phase).toBe('closing');
    expect(getRanked2026Status(schedule, new Date(finish - 1)).phase).toBe('closing');
    for (const time of [finish, finish + 1]) {
      expect(getRanked2026Status(schedule, new Date(time))).toEqual({
        phase: 'ended',
        masterPlusLocked: true,
      });
    }
  });
});

describe('Ranked 2026 across regions', () => {
  it('uses NA as the reference region', () => {
    expect(getRanked2026Schedule()).toEqual(getRanked2026Schedule('NA'));
  });

  it('keeps NA before its cutoff after EUW and LAN have already ended', () => {
    const now = new Date('2027-01-07T06:30:00.000Z');
    const regions: RankedRegion[] = ['EUW', 'LAN', 'NA'];
    expect(regions.map((region) => getRanked2026Status(getRanked2026Schedule(region), now).phase))
      .toEqual(['ended', 'ended', 'before-close']);
  });
});
