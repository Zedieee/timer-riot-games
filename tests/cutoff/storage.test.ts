import { describe, expect, it } from 'vitest';
import { cutoffSnapshotLimit } from '../../lib/cutoff/storage';

describe('cutoffSnapshotLimit', () => {
  it('covers a full 30-day window at 30-minute cadence (~1440 rows)', () => {
    expect(cutoffSnapshotLimit(30)).toBe(1440);
  });

  it('stays under the typical PostgREST max-rows safety cap', () => {
    expect(cutoffSnapshotLimit(90)).toBe(2000);
  });

  it('has a small-floor for short windows', () => {
    expect(cutoffSnapshotLimit(1)).toBe(100);
  });
});
