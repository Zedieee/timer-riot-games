'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import SideRailAds from '@/app/components/SideRailAds';
import Image from 'next/image';
import { getRankEmblemUrl } from '@/lib/decay/rankAssets';
import { Button, InputField, SelectField } from '../design-system/controls';
import { Alert } from '../design-system/feedback';
import layout from '../design-system/legacy-layout.module.css';
import PageMasthead from './PageMasthead';
import styles from './ClimbCalculator.module.css';
import {
  RANKS, getTier,
  AVG_LP_GAIN,
  AVG_LP_LOSS,
  FALLBACK_GM_CUTOFF,
  FALLBACK_CHALLENGER_CUTOFF,
  calculateGamesNeeded,
  calculateLpNeeded,
  expectedLpPerGame,
  isApexRank,
  riotTierToRank,
  type Rank,
} from '@/lib/rankData';
import { REGION_LABELS, CUTOFF_REGIONS } from '@/lib/cutoff/config';
import type { RiotRegion } from '@/lib/decay/types';
import type { DecayApiResponse } from '@/lib/decay/types';

interface CutoffState {
  grandmaster: number | null;
  challenger: number | null;
  updatedAt: string | null;
  loading: boolean;
}

function NumberField({ label, value, onChange, min, max }: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
}) {
  return <InputField type="number" label={label} min={min} max={max} step="any" value={value}
    onChange={event => {
      const next = Number(event.target.value);
      if (Number.isFinite(next)) onChange(Math.max(min, Math.min(max, next)));
    }} />;
}

function RankSelect({ label, value, onChange }: {
  label: string;
  value: Rank;
  onChange: (value: Rank) => void;
}) {
  return (
    <SelectField label={label} value={value} onChange={event => onChange(event.target.value as Rank)}>
      {RANKS.map(rank => <option key={rank}>{rank}</option>)}
    </SelectField>
  );
}

function RankMark({ rank, detail }: { rank: Rank; detail: string }) {
  return (
    <div className={styles.mark}>
      <Image src={getRankEmblemUrl(getTier(rank))} width={72} height={72} alt="" />
      <strong>{rank}</strong>
      <small>{detail}</small>
    </div>
  );
}

export default function ClimbCalculator({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  const [region, setRegion] = useState<RiotRegion>('NA');
  const [currentRank, setCurrentRank] = useState<Rank>('Gold III');
  const [currentLP, setCurrentLP] = useState(45);
  const [targetRank, setTargetRank] = useState<Rank>('Platinum IV');
  const [winrate, setWinrate] = useState(52);
  const [lpGain, setLpGain] = useState(AVG_LP_GAIN);
  const [lpLoss, setLpLoss] = useState(AVG_LP_LOSS);
  const [daysRemaining, setDaysRemaining] = useState(30);

  const [gameName, setGameName] = useState('');
  const [tagLine, setTagLine] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookedUpName, setLookedUpName] = useState<string | null>(null);

  const [cutoffs, setCutoffs] = useState<CutoffState>({
    grandmaster: null,
    challenger: null,
    updatedAt: null,
    loading: true,
  });

  useEffect(() => {
    let cancelled = false;
    setCutoffs({ grandmaster: null, challenger: null, updatedAt: null, loading: true });

    async function loadCutoffs() {
      try {
        const [gmRes, challRes] = await Promise.all([
          fetch(`/api/lp-cutoff?region=${region}&tier=grandmaster`),
          fetch(`/api/lp-cutoff?region=${region}&tier=challenger`),
        ]);
        const gm = gmRes.ok ? await gmRes.json() : null;
        const chall = challRes.ok ? await challRes.json() : null;
        if (cancelled) return;
        setCutoffs({
          grandmaster: typeof gm?.targetLp === 'number' ? gm.targetLp : null,
          challenger: typeof chall?.targetLp === 'number' ? chall.targetLp : null,
          updatedAt: (typeof chall?.targetLp === 'number' ? chall.updatedAt : null)
            ?? (typeof gm?.targetLp === 'number' ? gm.updatedAt : null),
          loading: false,
        });
      } catch {
        if (!cancelled) {
          setCutoffs({
            grandmaster: null,
            challenger: null,
            updatedAt: null,
            loading: false,
          });
        }
      }
    }

    void loadCutoffs();
    return () => {
      cancelled = true;
    };
  }, [region]);

  const lpMax = isApexRank(currentRank) ? 5000 : 100;

  const result = useMemo(() => {
    const currentIndex = RANKS.indexOf(currentRank);
    const targetIndex = RANKS.indexOf(targetRank);

    if (targetIndex < currentIndex) {
      return { error: 'Target rank must be higher than current rank' as string };
    }
    if (
      targetIndex === currentIndex &&
      !(isApexRank(currentRank) && isApexRank(targetRank))
    ) {
      return { error: 'Pick a higher target rank' as string };
    }

    const { lpNeeded, note, usedFallbackCutoff } = calculateLpNeeded({
      currentRank,
      currentLP: Math.min(currentLP, lpMax),
      targetRank,
      cutoffs: {
        grandmaster: cutoffs.grandmaster,
        challenger: cutoffs.challenger,
      },
    });

    if (lpNeeded <= 0) {
      return {
        error: `You already meet or exceed the ${targetRank} requirement on ${region}`,
      };
    }

    const games = calculateGamesNeeded(lpNeeded, winrate, lpGain, lpLoss);
    if (!games) {
      return { error: 'Your expected LP gain is zero or negative. Increase the win rate or improve the LP gained per win to estimate a climb.' };
    }
    const winsNeeded = Math.ceil(games.average * (winrate / 100));
    const minutesPerGame = 35;
    const totalHours = {
      best: (games.best * minutesPerGame) / 60,
      average: (games.average * minutesPerGame) / 60,
      worst: (games.slower * minutesPerGame) / 60,
    };

    const gamesPerDay = {
      best: games.best / daysRemaining,
      average: games.average / daysRemaining,
      worst: games.slower / daysRemaining,
    };
    const timePerDay = {
      best: (gamesPerDay.best * minutesPerGame) / 60,
      average: (gamesPerDay.average * minutesPerGame) / 60,
      worst: (gamesPerDay.worst * minutesPerGame) / 60,
    };

    if (timePerDay.average > 18) {
      return {
        error:
          'Impossible with that deadline — you would need more than 18 hours a day. Add days or lower the goal.',
      };
    }

    return {
      error: null as string | null,
      lpNeeded,
      note,
      usedFallbackCutoff,
      games,
      winsNeeded,
      totalHours,
      gamesPerDay,
      timePerDay,
    };
  }, [
    currentRank,
    currentLP,
    targetRank,
    winrate,
    lpGain,
    lpLoss,
    daysRemaining,
    cutoffs.grandmaster,
    cutoffs.challenger,
    region,
    lpMax,
  ]);

  const lookupAccount = useCallback(async () => {
    const name = gameName.trim();
    const tag = tagLine.trim().replace(/^#/, '');
    if (!name || !tag) {
      setLookupError('Enter your Riot ID as Name and Tag');
      return;
    }

    setLookupLoading(true);
    setLookupError(null);

    try {
      const res = await fetch(
        `/api/decay?gameName=${encodeURIComponent(name)}&tagLine=${encodeURIComponent(tag)}&region=${region}`
      );
      const data = (await res.json()) as DecayApiResponse & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Account lookup failed');
      }

      const solo = data.rankData?.find((q) => q.queueType === 'RANKED_SOLO_5x5');
      if (!solo) {
        throw new Error('No ranked Solo/Duo data found for this account');
      }

      const mapped = riotTierToRank(solo.tier, solo.rank);
      if (!mapped) {
        throw new Error(`Could not map rank ${solo.tier} ${solo.rank}`);
      }

      setCurrentRank(mapped);
      setCurrentLP(solo.leaguePoints);
      const total = solo.wins + solo.losses;
      if (total > 0) {
        setWinrate(Math.round((solo.wins / total) * 100));
      }
      setLookedUpName(`${data.gameName}#${data.tagLine}`);
    } catch (error) {
      setLookupError(error instanceof Error ? error.message : 'Lookup failed');
      setLookedUpName(null);
    } finally {
      setLookupLoading(false);
    }
  }, [gameName, tagLine, region]);


  const apexLoading = cutoffs.loading && (targetRank === 'Grandmaster' || targetRank === 'Challenger');
  return (
    <main className={styles.page}>
      <SideRailAds />
      <PageMasthead kicker="League of Legends · Climb tools" title={title}>{subtitle}</PageMasthead>
      <div className={layout.container + ' ' + styles.content}>
        <section className={styles.importer}>
          <div>
            <h2>Load your account</h2>
            <p>Import your Solo/Duo rank, LP and win rate or enter them below.</p>
          </div>
          <form onSubmit={event => {
            event.preventDefault();
            if (!lookupLoading) void lookupAccount();
          }}>
            <InputField label="Riot ID" placeholder="Game name" value={gameName} readOnly={lookupLoading}
              onChange={e => setGameName(e.target.value)} />
            <InputField label="Tag" placeholder="NA1" value={tagLine} readOnly={lookupLoading}
              onChange={e => setTagLine(e.target.value)} />
            <SelectField label="Server" value={region} disabled={lookupLoading}
              onChange={event => {
                setRegion(event.target.value as RiotRegion);
                setLookedUpName(null);
                setLookupError(null);
              }}>
              {CUTOFF_REGIONS.map(r => <option key={r} value={r}>{r} · {REGION_LABELS[r]}</option>)}
            </SelectField>
            <Button type="submit" loading={lookupLoading}>{lookupLoading ? 'Looking up…' : 'Look up'}</Button>
          </form>
          {lookupError && <Alert tone="error" announce="assertive">{lookupError}</Alert>}
          {lookedUpName && !lookupError && <p role="status">Loaded {lookedUpName}</p>}
        </section>
        <section className={styles.setup}>
          <h2>Climb setup</h2>
          <div className={styles.path}>
            <RankMark rank={currentRank} detail={currentLP + ' LP'} />
            <span aria-hidden="true">→</span>
            <RankMark rank={targetRank} detail="Target rank" />
          </div>
          <div className={styles.fields}>
            <RankSelect label="Current rank" value={currentRank} onChange={setCurrentRank} />
            <NumberField label="Current LP" value={currentLP} onChange={setCurrentLP} min={0} max={lpMax} />
            <RankSelect label="Target rank" value={targetRank} onChange={setTargetRank} />
            <NumberField label="Winrate (%)" value={winrate} onChange={setWinrate} min={30} max={80} />
            <NumberField label="LP per win" value={lpGain} onChange={setLpGain} min={5} max={50} />
            <NumberField label="LP per loss" value={lpLoss} onChange={setLpLoss} min={5} max={50} />
            <NumberField label="Days remaining" value={daysRemaining} onChange={setDaysRemaining} min={1} max={120} />
            <div className={styles.expected}>Expected LP/game
              <strong>{expectedLpPerGame(winrate, lpGain, lpLoss).toFixed(1)}</strong>
            </div>
          </div>
          <small>{isApexRank(currentRank) ? 'Master+ uses ladder LP.' : 'Each division spans 0–100 LP.'} Game length assumed at 35 minutes.</small>
          <a className={styles.jump} href="#estimate">View estimate ↓</a>
        </section>
        <div className={styles.results} id="estimate" tabIndex={-1}>
          <section className={styles.pace} role="status" aria-atomic="true">
            <h2>Estimated pace</h2>
            {apexLoading ? <p>Checking {region} targets…</p> : result.error ? (
              <p className={styles.message}>{result.error}</p>
            ) : (
              <>
                <p className={styles.value}>{result.gamesPerDay?.average.toFixed(1)} <span>games/day</span></p>
                <p>Based on {daysRemaining} days, {winrate}% win rate and constant LP gains and losses</p>
              </>
            )}
          </section>
          {!apexLoading && !result.error && (
            <section className={styles.summary}>
              <h3>Games required</h3>
              <dl>
                <div><dt>All wins</dt><dd>{result.games?.best} games</dd></div>
                <div className={styles.highlight}><dt>At expected LP gain</dt><dd>{result.games?.average} games</dd></div>
                <div><dt>At 30% less LP per game</dt><dd>{result.games?.slower} games</dd></div>
              </dl>
              <h3>Summary</h3>
              <dl>
                <div><dt>Server</dt><dd>{region} · {REGION_LABELS[region]}</dd></div>
                <div><dt>LP needed</dt><dd>{result.lpNeeded} LP</dd></div>
                <div><dt>LP swings</dt><dd>+{lpGain} / −{lpLoss}</dd></div>
                <div><dt>Wins (est.)</dt><dd>~{result.winsNeeded}</dd></div>
                <div><dt>Total time</dt><dd>{result.totalHours?.average.toFixed(1)} hours</dd></div>
                <div><dt>Per day</dt><dd>{result.gamesPerDay?.average.toFixed(1)} games · {result.timePerDay?.average.toFixed(1)} h</dd></div>
              </dl>
              {result.note && <small>{result.note}{result.usedFallbackCutoff && ' (estimate until the next cutoff update)'}</small>}
            </section>
          )}
        </div>
        <section className={styles.targets} aria-label="Regional LP targets">
          <div>
            <h2>{region} LP targets</h2>
            <p>From the <Link href={`/lp-cutoff/${region.toLowerCase()}/challenger`}>LP cutoff tracker</Link></p>
            {cutoffs.updatedAt && <small>Updated {new Date(cutoffs.updatedAt).toLocaleString()}</small>}
          </div>
          {(['grandmaster', 'challenger'] as const).map(tier => (
            <div key={tier}>
              <Image src={getRankEmblemUrl(tier)} alt="" width={64} height={64} />
              <div>
                <p>{tier === 'grandmaster' ? 'Grandmaster' : 'Challenger'} · {cutoffs.loading ? 'Loading' : cutoffs[tier] == null ? 'Estimate' : 'Tracker'}</p>
                <strong>{cutoffs.loading ? '…' : (cutoffs[tier] ?? (tier === 'grandmaster' ? FALLBACK_GM_CUTOFF : FALLBACK_CHALLENGER_CUTOFF)) + ' LP'}</strong>
              </div>
            </div>
          ))}
        </section>
      </div>
    </main>
  );
}
