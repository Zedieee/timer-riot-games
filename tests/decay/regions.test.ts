import { describe, expect, it } from 'vitest';
import {
  getContinent,
  getRegionalRoutingForPlatform,
} from '@/lib/decay/regions';

describe('decay regions', () => {
  it('maps UI regions to continental routing (match APIs)', () => {
    expect(getContinent('NA')).toBe('americas');
    expect(getContinent('KR')).toBe('asia');
    expect(getContinent('OCE')).toBe('sea');
  });

  it('maps platform hosts to tft-match-v1 / match-v5 routing', () => {
    expect(getRegionalRoutingForPlatform('na1')).toBe('americas');
    expect(getRegionalRoutingForPlatform('la2')).toBe('americas');
    expect(getRegionalRoutingForPlatform('euw1')).toBe('europe');
    expect(getRegionalRoutingForPlatform('kr')).toBe('asia');
    expect(getRegionalRoutingForPlatform('oc1')).toBe('sea');
  });
});