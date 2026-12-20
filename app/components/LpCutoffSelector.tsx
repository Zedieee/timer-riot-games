'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import type { RiotRegion } from '@/lib/decay/types';
import type { ApexTier } from '@/lib/riot/apex-cutoff';
import { CUTOFF_REGIONS, CUTOFF_TIERS, REGION_LABELS, TIER_LABELS, regionSlug } from '@/lib/cutoff/config';
import { ChoiceGroup, SelectField } from '../design-system/controls';
import styles from './CutoffTracker.module.css';

const games = [
  { value: '/lp-cutoff', label: 'LoL' },
  { value: '/tft-lp-cutoff', label: 'TFT' },
];

export default function LpCutoffSelector({ region, tier, basePath = '/lp-cutoff' }: {
  region: RiotRegion;
  tier: ApexTier;
  basePath?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  function go(path: string, server: RiotRegion, rank: ApexTier) {
    startTransition(() => router.push(`${path}/${regionSlug(server)}/${rank}`, { scroll: false }));
  }

  return (
    <section aria-label="Cutoff filters" className={styles.filters}>
      <ChoiceGroup label="Game" value={basePath} options={games} onChange={path => go(path, region, tier)} />
      <SelectField label="Server" value={region} onChange={e => go(basePath, e.target.value as RiotRegion, tier)}>
        {CUTOFF_REGIONS.map(value => <option key={value} value={value}>{value} · {REGION_LABELS[value]}</option>)}
      </SelectField>
      <SelectField label="Rank" value={tier} onChange={e => go(basePath, region, e.target.value as ApexTier)}>
        {CUTOFF_TIERS.map(value => <option key={value} value={value}>{TIER_LABELS[value]}</option>)}
      </SelectField>
      <span role="status" className={pending ? styles.loading : 'sr-only'}>{pending ? 'Loading cutoff…' : ''}</span>
    </section>
  );
}
