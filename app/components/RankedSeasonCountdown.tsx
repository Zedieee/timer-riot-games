'use client';

import { useId, useState } from 'react';
import type { SeasonData } from '@/app/api/lib/getSeasonData';
import {
  getRegionalSeason, RANKED_REFERENCE_REGION, RANKED_REGIONS, type RankedRegion,
} from '@/lib/riot/ranked-calendar';
import CountdownTimer from './CountdownTimer';
import { SelectField } from '../design-system/controls';
import styles from './RankedCountdownCard.module.css';

export default function RankedSeasonCountdown({
  season, fixedRegion, initialNow, appearance,
}: {
  season: SeasonData;
  fixedRegion?: RankedRegion;
  initialNow: number;
  appearance?: 'legacy';
}) {
  const [selectedRegion, setSelectedRegion] = useState(RANKED_REFERENCE_REGION);
  const region = fixedRegion ?? selectedRegion;
  const id = useId();
  const regional = getRegionalSeason(season, region);
  const legacy = appearance === 'legacy';

  return (
    <section className={legacy ? styles.card : undefined} aria-label={legacy ? 'Ranked season countdown' : undefined}>
      {!legacy && !fixedRegion && regional.cutoff && (
        <div className="mb-4 flex items-center justify-center gap-2">
          <label htmlFor={id}>Ranked server</label>
          <select id={id} value={region} className="rounded bg-site-surface px-2 py-1"
            onChange={(event) => setSelectedRegion(event.target.value as RankedRegion)}>
            {RANKED_REGIONS.map((option) => <option key={option}>{option}</option>)}
          </select>
        </div>
      )}
      <CountdownTimer
        key={region}
        {...regional.season}
        seasonName={fixedRegion || regional.cutoff ? `${regional.season.seasonName} · ${region}` : season.seasonName}
        timeZone={fixedRegion || regional.cutoff ? regional.timeZone : undefined}
        rankedCutoff={regional.cutoff}
        initialNow={initialNow}
        appearance={appearance}
        regionCode={legacy && regional.cutoff ? region : undefined}
        regionControl={legacy && !fixedRegion && regional.cutoff ? (
          <SelectField label="Ranked server" id={id} value={region}
            onChange={(event) => setSelectedRegion(event.target.value as RankedRegion)}>
            <option value="NA">North America (NA)</option>
            <option value="LAN">Latin America North (LAN)</option>
            <option value="EUW">Europe West (EUW)</option>
          </SelectField>
        ) : undefined}
      />
    </section>
  );
}
