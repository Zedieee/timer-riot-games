'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Navigation from '@/app/components/Navigation';
import SideRailAds from '@/app/components/SideRailAds';
import RankEmblem from '@/app/components/RankEmblem';
import {
  RANKS,
  AVG_LP_GAIN,
  AVG_LP_LOSS,
  FALLBACK_GM_CUTOFF,
  FALLBACK_CHALLENGER_CUTOFF,
  calculateGamesNeeded,
  calculateLpNeeded,
  calculateSuccessProbability,
  isApexRank,
  riotTierToRank,
  type Rank,
} from '@/lib/rankData';
import { REGION_LABELS, CUTOFF_REGIONS } from '@/lib/cutoff/config';
import type { RiotRegion } from '@/lib/decay/types';
import type { DecayApiResponse } from '@/lib/decay/types';

type Mode = 'full' | 'quick';

interface CutoffState {
  grandmaster: number | null;
  challenger: number | null;
  updatedAt: string | null;
  loading: boolean;
}

const inputClass =
  'w-full rounded-xl border border-[rgba(200,170,110,0.16)] bg-[#0A0E12]/90 px-4 py-3 text-[#F0E6D2] outline-none transition focus:border-[#C8AA6E]/60 focus:ring-2 focus:ring-[#C8AA6E]/15';

function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  suffix,
  hint,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  suffix?: string;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5B5A56]">
        {label}
      </span>
      <div className="relative">
        <input
          type="number"
          value={Number.isFinite(value) ? value : 0}
          min={min}
          max={max}
          onChange={(e) => {
            const next = Number(e.target.value);
            if (!Number.isFinite(next)) return;
            let clamped = next;
            if (typeof min === 'number') clamped = Math.max(min, clamped);
            if (typeof max === 'number') clamped = Math.min(max, clamped);
            onChange(clamped);
          }}
          className={inputClass}
        />
        {suffix ? (
          <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-[#A09B8C]">
            {suffix}
          </span>
        ) : null}
      </div>
      {hint ? <p className="mt-1.5 text-xs text-[#5B5A56]">{hint}</p> : null}
    </label>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: Array<{ value: string; label: string }>;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5B5A56]">
        {label}
      </span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${inputClass} appearance-none`}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function ClimbCalculator({
  mode,
  title,
  subtitle,
  alternateHref,
  alternateLabel,
}: {
  mode: Mode;
  title: string;
  subtitle: string;
  alternateHref: string;
  alternateLabel: string;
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
    setCutoffs((prev) => ({ ...prev, loading: true }));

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
          grandmaster: typeof gm?.cutoffLp === 'number' ? gm.cutoffLp : null,
          challenger: typeof chall?.cutoffLp === 'number' ? chall.cutoffLp : null,
          updatedAt: chall?.updatedAt ?? gm?.updatedAt ?? null,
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
    const winsNeeded = Math.ceil(games.average * (winrate / 100));
    const minutesPerGame = 35;
    const totalHours = {
      best: (games.best * minutesPerGame) / 60,
      average: (games.average * minutesPerGame) / 60,
      worst: (games.worst * minutesPerGame) / 60,
    };

    if (mode === 'full') {
      const gamesPerDay = {
        best: games.best / daysRemaining,
        average: games.average / daysRemaining,
        worst: games.worst / daysRemaining,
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

      const probability = calculateSuccessProbability(
        games.average,
        daysRemaining,
        winrate
      );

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
        probability,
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
    mode,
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

  const probabilityColor =
    result && 'probability' in result && result.probability != null
      ? result.probability >= 75
        ? 'text-emerald-400'
        : result.probability >= 50
          ? 'text-yellow-400'
          : 'text-red-400'
      : 'text-[#C8AA6E]';

  return (
    <div className="min-h-screen bg-gradient-to-b from-black via-[#07090D] to-[#0A0E12]">
      <Navigation />
      <SideRailAds />

      <main className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
        <header className="mb-10 max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C8AA6E]/80">
            Climb tools
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#F0E6D2] sm:text-4xl">
            {title}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[#A09B8C]">{subtitle}</p>
        </header>

        {/* Account lookup */}
        <section className="mb-8 rounded-[1.5rem] border border-[rgba(200,170,110,0.14)] bg-gradient-to-br from-[#C8AA6E]/6 via-[#111318]/95 to-[#0A0E12] p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-[#F0E6D2]">Load your account</h2>
              <p className="mt-1 text-sm text-[#A09B8C]">
                Pulls Solo/Duo rank, LP and winrate from Riot — then you can tweak the rest.
              </p>
            </div>
            {lookedUpName ? (
              <p className="rounded-full border border-[rgba(200,170,110,0.2)] bg-[#0A0E12]/70 px-3 py-1 text-xs text-[#C8AA6E]">
                Loaded {lookedUpName}
              </p>
            ) : null}
          </div>

          <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr_auto_auto] sm:items-end">
            <label className="block">
              <span className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5B5A56]">
                Riot ID
              </span>
              <input
                value={gameName}
                onChange={(e) => setGameName(e.target.value)}
                placeholder="Summoner"
                className={inputClass}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void lookupAccount();
                }}
              />
            </label>
            <span className="hidden pb-3 text-[#C8AA6E] sm:block">#</span>
            <label className="block">
              <span className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5B5A56]">
                Tag
              </span>
              <input
                value={tagLine}
                onChange={(e) => setTagLine(e.target.value)}
                placeholder="NA1"
                className={inputClass}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void lookupAccount();
                }}
              />
            </label>
            <SelectField
              label="Server"
              value={region}
              onChange={(v) => setRegion(v as RiotRegion)}
              options={CUTOFF_REGIONS.map((r) => ({
                value: r,
                label: `${r} · ${REGION_LABELS[r]}`,
              }))}
            />
            <button
              type="button"
              onClick={() => void lookupAccount()}
              disabled={lookupLoading}
              className="h-[50px] rounded-xl bg-gradient-to-r from-[#C8AA6E] to-[#E0C080] px-6 text-sm font-bold text-black transition hover:brightness-110 disabled:opacity-60"
            >
              {lookupLoading ? 'Looking up…' : 'Look up'}
            </button>
          </div>
          {lookupError ? (
            <p className="mt-3 text-sm text-red-400">{lookupError}</p>
          ) : null}
        </section>

        {/* Live cutoffs */}
        <section className="mb-8 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-[rgba(200,170,110,0.12)] bg-[#111318]/90 px-5 py-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5B5A56]">
              {region} Grandmaster cutoff
            </p>
            <p className="mt-2 text-3xl font-bold text-[#F0E6D2]">
              {cutoffs.loading
                ? '…'
                : `${cutoffs.grandmaster ?? FALLBACK_GM_CUTOFF} LP`}
            </p>
            <p className="mt-1 text-xs text-[#5B5A56]">
              {cutoffs.grandmaster != null
                ? 'Live from LP cutoff tracker'
                : 'Estimate until sync data is available'}
            </p>
          </div>
          <div className="rounded-2xl border border-[rgba(200,170,110,0.12)] bg-[#111318]/90 px-5 py-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5B5A56]">
              {region} Challenger cutoff
            </p>
            <p className="mt-2 text-3xl font-bold text-[#C8AA6E]">
              {cutoffs.loading
                ? '…'
                : `${cutoffs.challenger ?? FALLBACK_CHALLENGER_CUTOFF} LP`}
            </p>
            {cutoffs.updatedAt ? (
              <p className="mt-1 text-xs text-[#5B5A56]">
                Updated {new Date(cutoffs.updatedAt).toLocaleString()}
              </p>
            ) : (
              <p className="mt-1 text-xs text-[#5B5A56]">
                {cutoffs.challenger != null
                  ? 'Live from LP cutoff tracker'
                  : 'Estimate until sync data is available'}
              </p>
            )}
          </div>
        </section>

        <div className="grid gap-8 lg:grid-cols-2">
          {/* Inputs */}
          <section className="rounded-[1.5rem] border border-[rgba(200,170,110,0.12)] bg-[#111318]/95 p-5 sm:p-7">
            <h2 className="mb-6 text-xl font-semibold text-[#F0E6D2]">Climb setup</h2>

            <div className="mb-5">
              <RankEmblem
                tier={
                  isApexRank(currentRank)
                    ? currentRank.toUpperCase()
                    : currentRank.split(' ')[0].toUpperCase()
                }
                rank={isApexRank(currentRank) ? 'I' : currentRank.split(' ')[1]}
                leaguePoints={currentLP}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                label="Current rank"
                value={currentRank}
                onChange={(v) => setCurrentRank(v as Rank)}
                options={RANKS.map((r) => ({ value: r, label: r }))}
              />
              <NumberField
                label="Current LP"
                value={currentLP}
                onChange={setCurrentLP}
                min={0}
                max={lpMax}
                hint={
                  isApexRank(currentRank)
                    ? 'Master+ uses the live ladder LP'
                    : '0–100 inside a division'
                }
              />
              <SelectField
                label="Target rank"
                value={targetRank}
                onChange={(v) => setTargetRank(v as Rank)}
                options={RANKS.map((r) => ({ value: r, label: r }))}
              />
              <NumberField
                label="Winrate"
                value={winrate}
                onChange={setWinrate}
                min={30}
                max={80}
                suffix="%"
              />
              <NumberField
                label="LP per win"
                value={lpGain}
                onChange={setLpGain}
                min={5}
                max={50}
                hint="+LP when you win"
              />
              <NumberField
                label="LP per loss"
                value={lpLoss}
                onChange={setLpLoss}
                min={5}
                max={50}
                hint="−LP when you lose"
              />
              {mode === 'full' ? (
                <NumberField
                  label="Days remaining"
                  value={daysRemaining}
                  onChange={setDaysRemaining}
                  min={1}
                  max={120}
                />
              ) : null}
            </div>

            <p className="mt-5 text-xs leading-relaxed text-[#5B5A56]">
              Expected LP/game ≈ {((winrate / 100) * lpGain - ((100 - winrate) / 100) * lpLoss).toFixed(1)}{' '}
              with +{lpGain} / −{lpLoss}. Apex targets use {region} cutoffs
              {cutoffs.challenger != null ? ` (Challenger ${cutoffs.challenger} LP)` : ''}.
            </p>
          </section>

          {/* Results */}
          <section className="space-y-4">
            {result.error ? (
              <div className="rounded-[1.5rem] border border-red-500/20 bg-red-500/8 p-8 text-center">
                <p className="text-red-300">{result.error}</p>
              </div>
            ) : (
              <>
                {mode === 'full' && 'probability' in result ? (
                  <div className="rounded-[1.5rem] border border-[rgba(200,170,110,0.14)] bg-gradient-to-br from-[#C8AA6E]/10 to-[#111318] p-8 text-center">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5B5A56]">
                      Success chance
                    </p>
                    <p className={`mt-2 text-6xl font-bold ${probabilityColor}`}>
                      {Math.round(result.probability ?? 0)}%
                    </p>
                    <p className="mt-2 text-sm text-[#A09B8C]">
                      Based on {daysRemaining} days and {winrate}% WR
                    </p>
                  </div>
                ) : (
                  <div className="rounded-[1.5rem] border border-[rgba(200,170,110,0.14)] bg-gradient-to-br from-[#C8AA6E]/10 to-[#111318] p-8 text-center">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5B5A56]">
                      Most likely
                    </p>
                    <p className="mt-2 text-6xl font-bold text-[#C8AA6E]">
                      {result.games?.average}
                    </p>
                    <p className="mt-2 text-lg text-[#F0E6D2]">games needed</p>
                  </div>
                )}

                <div className="rounded-[1.5rem] border border-[rgba(200,170,110,0.12)] bg-[#111318]/95 p-6">
                  <h3 className="mb-4 text-sm font-semibold uppercase tracking-[0.16em] text-[#5B5A56]">
                    Games required
                  </h3>
                  <div className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-[#A09B8C]">Best case</span>
                      <span className="font-semibold text-emerald-400">
                        {result.games?.best} games
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-[#A09B8C]">Most likely</span>
                      <span className="text-xl font-bold text-[#F0E6D2]">
                        {result.games?.average} games
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-[#A09B8C]">Worst case</span>
                      <span className="font-semibold text-[#A09B8C]">
                        {result.games?.worst} games
                      </span>
                    </div>
                  </div>
                </div>

                <div className="rounded-[1.5rem] border border-[rgba(200,170,110,0.12)] bg-[#111318]/95 p-6">
                  <h3 className="mb-4 text-sm font-semibold uppercase tracking-[0.16em] text-[#5B5A56]">
                    Summary
                  </h3>
                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between">
                      <span className="text-[#A09B8C]">Server</span>
                      <span className="text-[#F0E6D2]">
                        {region} · {REGION_LABELS[region]}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#A09B8C]">LP needed</span>
                      <span className="font-semibold text-[#C8AA6E]">
                        {result.lpNeeded} LP
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#A09B8C]">LP swings</span>
                      <span className="text-[#F0E6D2]">
                        +{lpGain} / −{lpLoss}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#A09B8C]">Wins (est.)</span>
                      <span className="text-[#F0E6D2]">~{result.winsNeeded}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#A09B8C]">Total time</span>
                      <span className="text-[#F0E6D2]">
                        {result.totalHours?.average.toFixed(1)} hours
                      </span>
                    </div>
                    {mode === 'full' && 'gamesPerDay' in result && result.gamesPerDay ? (
                      <div className="flex justify-between">
                        <span className="text-[#A09B8C]">Per day</span>
                        <span className="text-[#F0E6D2]">
                          {result.gamesPerDay.average.toFixed(1)} games ·{' '}
                          {result.timePerDay?.average.toFixed(1)} h
                        </span>
                      </div>
                    ) : null}
                    {result.note ? (
                      <p className="border-t border-[rgba(200,170,110,0.08)] pt-3 text-xs text-[#A09B8C]">
                        {result.note}
                        {result.usedFallbackCutoff
                          ? ' (estimate — cutoff sync still catching up)'
                          : ''}
                      </p>
                    ) : null}
                  </div>
                </div>
              </>
            )}

            <Link
              href={alternateHref}
              className="flex items-center justify-between rounded-2xl border border-[rgba(200,170,110,0.12)] bg-[#111318]/80 px-5 py-4 transition hover:border-[#C8AA6E]/35"
            >
              <span className="text-sm text-[#A09B8C]">{alternateLabel}</span>
              <span className="text-sm font-semibold text-[#C8AA6E]">Open →</span>
            </Link>

            <p className="text-center text-xs text-[#5B5A56]">
              Cutoffs from{' '}
              <Link href={`/lp-cutoff/${region.toLowerCase()}/challenger`} className="text-[#C8AA6E] hover:underline">
                LP cutoff tracker
              </Link>
              . Game length assumed at 35 minutes.
            </p>
          </section>
        </div>
      </main>

      <footer className="mt-10 border-t border-[rgba(200,170,110,0.1)] py-8 text-center text-xs text-[#5B5A56]">
        © {new Date().getFullYear()} End of Season Tracker
      </footer>
    </div>
  );
}
