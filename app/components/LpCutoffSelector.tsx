'use client';

import { useRouter } from 'next/navigation';
import type { RiotRegion } from '@/lib/decay/types';
import type { ApexTier } from '@/lib/riot/apex-cutoff';
import {
  CUTOFF_REGIONS,
  CUTOFF_TIERS,
  REGION_LABELS,
  TIER_LABELS,
  regionSlug,
} from '@/lib/cutoff/config';

interface LpCutoffSelectorProps {
  region: RiotRegion;
  tier: ApexTier;
  /** Path prefix. League uses `/lp-cutoff`; TFT uses `/tft-lp-cutoff`. */
  basePath?: string;
}

const selectClass =
  'w-full appearance-none rounded-lg border border-site-contrast/10 bg-site-canvas px-4 py-2.5 text-sm font-semibold text-site-text focus:border-site-accent focus:outline-none';

export default function LpCutoffSelector({
  region,
  tier,
  basePath = '/lp-cutoff',
}: LpCutoffSelectorProps) {
  const router = useRouter();

  function go(nextRegion: RiotRegion, nextTier: ApexTier) {
    router.push(`${basePath}/${regionSlug(nextRegion)}/${nextTier}`);
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <label className="block">
        <span className="mb-1.5 block text-center text-xs font-bold uppercase tracking-[0.14em] text-site-muted">
          Server
        </span>
        <select
          className={selectClass}
          value={region}
          onChange={(e) => go(e.target.value as RiotRegion, tier)}
        >
          {CUTOFF_REGIONS.map((value) => (
            <option key={value} value={value}>
              {value} · {REGION_LABELS[value]}
            </option>
          ))}
        </select>
      </label>

      <label className="block">
        <span className="mb-1.5 block text-center text-xs font-bold uppercase tracking-[0.14em] text-site-muted">
          Desired Rank
        </span>
        <select
          className={selectClass}
          value={tier}
          onChange={(e) => go(region, e.target.value as ApexTier)}
        >
          {CUTOFF_TIERS.map((value) => (
            <option key={value} value={value}>
              {TIER_LABELS[value]}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
