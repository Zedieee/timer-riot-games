'use client';

import Image from 'next/image';
import { useEffect, useMemo, useRef, useState } from 'react';
import Navigation from '@/app/components/Navigation';
import SideRailAds from '@/app/components/SideRailAds';
import RankEmblem from '@/app/components/RankEmblem';
import SupportButton from '@/app/components/SupportButton';
import { getRankEmblemUrl, getTierTheme } from '@/lib/decay/rankAssets';
import {
  groupSavedAccounts,
  loadSavedAccounts,
  saveAccountFromResponse,
  updateCachedData,
  type SavedPlayerGroup,
} from '@/lib/decay/storage';
import { VALID_REGIONS } from '@/lib/decay/regions';
import {
  DECAY_QUEUE_CONFIG,
  type DecayQueueMode,
} from '@/lib/decay/queues';
import type { DecayApiResponse, RiotRegion, SavedDecayAccount } from '@/lib/decay/types';

function formatDate(timestamp: number | null): string {
  if (!timestamp) return 'No matches';
  return new Date(timestamp).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatRelativeDays(days: number): string {
  if (!Number.isFinite(days)) return 'N/A';
  if (days === 0) return 'today';
  if (days === 1) return '1 day';
  return `${days} days`;
}

function formatTier(tier: string | null): string {
  if (!tier) return 'Unranked';
  return tier.charAt(0) + tier.slice(1).toLowerCase();
}

function getTrustedDecay(data: DecayApiResponse) {
  // Older saved results may have mistaken an upstream failure for active decay.
  return data.historyStatus === 'complete' || data.decay?.isDecayEligible === false ? data.decay : null;
}

function getSavedTier(data: DecayApiResponse) {
  const queue = DECAY_QUEUE_CONFIG[data.queueMode ?? 'solo'].rankQueueType;
  return data.rankData.find((rank) => rank.queueType === queue)?.tier ?? data.decay?.tier ?? null;
}

function getStatusMeta(
  data: DecayApiResponse,
  queueConfig: (typeof DECAY_QUEUE_CONFIG)[DecayQueueMode]
) {
  const decay = getTrustedDecay(data);
  if (!decay) {
    return {
      tone: 'warning' as const,
      title: 'Decay estimate unavailable',
      subtitle: data.historyStatus === 'empty' ? 'No ranked matches in the available history.'
        : data.historyStatus === 'partial' ? 'Riot returned incomplete match history.'
        : 'Refresh to check for current match history.',
      detail: 'Check your banked days in the Riot client.',
    };
  }
  const minTierLabel = queueConfig.ruleset === 'tft' ? 'Master' : 'Diamond';

  if (!decay.isDecayEligible) {
    return {
      tone: 'safe' as const,
      title: 'No decay risk',
      subtitle: `Below ${minTierLabel} · LP is safe at ${formatTier(decay.tier)}`,
      detail: `Ranked decay only applies to ${minTierLabel} and above.`,
    };
  }

  if (decay.isCurrentlyDecaying) {
    return {
      tone: 'danger' as const,
      title: 'Decay risk estimated',
      subtitle: `Up to ${decay.lpLossPerDecay} LP per decay event at this rank`,
      detail: `Check your actual bank in the Riot client. Play a ${queueConfig.playNoun} to bank protection.`,
      progress: 0,
    };
  }

  const progress =
    decay.maxBankedDays > 0
      ? Math.round((decay.bankedDays / decay.maxBankedDays) * 100)
      : 0;

  return {
    tone: 'warning' as const,
    title: `${decay.bankedDays} estimated banked days left`,
    subtitle: `${decay.bankedDays} / ${decay.maxBankedDays} days protected`,
    detail: `The Riot client shows your actual bank. Decay can cost ${decay.lpLossPerDecay} LP per event at this rank.`,
    progress,
  };
}

const toneStyles = {
  safe: {
    panel: 'border-site-contrast/10 bg-gradient-to-r from-site-accent/8 via-site-surface/90 to-site-canvas/90',
    icon: 'border-site-contrast/10 bg-site-accent/10 text-site-accent',
    title: 'text-site-text',
    bar: 'from-site-accent/70 to-site-accent',
  },
  warning: {
    panel: 'border-site-contrast/10 bg-gradient-to-r from-site-accent/10 via-site-surface/90 to-site-canvas/90',
    icon: 'border-site-accent/25 bg-site-accent/12 text-site-accent',
    title: 'text-site-text',
    bar: 'from-site-accent/70 to-site-text',
  },
  danger: {
    panel: 'border-site-error/20 bg-gradient-to-r from-red-500/8 via-site-surface/90 to-site-canvas/90',
    icon: 'border-site-error/25 bg-site-error/10 text-site-error-text',
    title: 'text-site-error-text',
    bar: 'from-red-500/80 to-red-400',
  },
};

function DecayStatusCard({
  data,
  queueConfig,
}: {
  data: DecayApiResponse;
  queueConfig: (typeof DECAY_QUEUE_CONFIG)[DecayQueueMode];
}) {
  const meta = getStatusMeta(data, queueConfig);
  const styles = toneStyles[meta.tone];
  const progress = meta.progress ?? null;

  return (
    <div className={`rounded-2xl border p-4 sm:p-5 ${styles.panel}`}>
      <div className="flex items-start gap-4">
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border text-lg ${styles.icon}`}
        >
          {meta.tone === 'safe' && '✓'}
          {meta.tone === 'warning' && '◷'}
          {meta.tone === 'danger' && '!'}
        </div>

        <div className="min-w-0 flex-1">
          <p className={`text-base font-semibold tracking-tight sm:text-lg ${styles.title}`}>
            {meta.title}
          </p>
          <p className="mt-1 text-sm text-site-muted">{meta.subtitle}</p>
          <p className="mt-2 text-xs leading-relaxed text-site-dim">{meta.detail}</p>

          {progress !== null ? (
            <div className="mt-4">
              <div className="mb-1.5 flex justify-between text-[10px] uppercase tracking-[0.16em] text-site-dim">
                <span>Bank protection</span>
                <span>{progress}%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-site-canvas/80">
                <div
                  className={`h-full rounded-full bg-gradient-to-r transition-all duration-500 ${styles.bar}`}
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function ResultsPanel({
  data,
  queueConfig,
  refreshing,
  onRefresh,
}: {
  data: DecayApiResponse | null;
  queueConfig: (typeof DECAY_QUEUE_CONFIG)[DecayQueueMode];
  refreshing: boolean;
  onRefresh: () => void;
}) {
  if (!data) {
    return (
      <div className="flex h-full min-h-[420px] flex-col items-center justify-center rounded-[1.5rem] border border-dashed border-site-contrast/10 bg-site-surface/50 px-6 text-center">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-site-contrast/10 bg-site-canvas/80 text-2xl">
          ⏳
        </div>
        <p className="max-w-xs text-base text-site-muted">
          Results appear here when you search or pick a saved account.
        </p>
      </div>
    );
  }

  const meta = getStatusMeta(data, queueConfig);
  const decay = getTrustedDecay(data);
  const { rankData } = data;
  const activeQueue = rankData.find((q) => q.queueType === queueConfig.rankQueueType);

  const stats = [
    {
      label: 'Last ranked',
      value: decay ? formatRelativeDays(decay.daysSinceLastGame) : 'Unavailable',
      hint: decay ? formatDate(decay.lastMatchAt) : null,
    },
    {
      label: 'Protection',
      value: decay?.isDecayEligible
        ? `${decay.bankedDays}/${decay.maxBankedDays}`
        : 'N/A',
      hint: decay?.isDecayEligible
        ? `${decay.lpLossPerDecay} LP/day`
        : !decay ? null : queueConfig.ruleset === 'tft'
          ? 'Master+ only'
          : 'Diamond+ only',
    },
    {
      label: 'Matches',
      value: String(data.matchHistory.length),
      hint: data.region,
    },
  ];

  return (
    <div className={`flex h-full flex-col overflow-hidden rounded-[1.5rem] border border-site-contrast/10 bg-gradient-to-br ${meta.tone === 'safe' ? 'from-site-accent/8' : meta.tone === 'danger' ? 'from-red-500/8' : 'from-site-accent/12'} to-site-surface/95`}>
      <div className="flex items-start justify-between gap-4 border-b border-site-contrast/10 px-5 py-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-site-dim">
            Result
          </p>
          <h2 className="mt-1 truncate text-xl font-bold text-site-text">
            {data.gameName}
            <span className="text-site-accent">#{data.tagLine}</span>
          </h2>
          <p className="mt-1 text-xs text-site-muted">
            {data.regionServer} · synced {formatDate(data.fetchedAt)}
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="shrink-0 rounded-full border border-site-contrast/10 bg-site-canvas/70 px-4 py-2 text-xs font-semibold text-site-accent transition hover:border-site-accent/40 hover:bg-site-accent/8 disabled:opacity-60"
        >
          {refreshing ? 'Syncing...' : 'Refresh'}
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-5 p-5">
        <RankEmblem
          tier={activeQueue?.tier}
          rank={activeQueue?.rank}
          leaguePoints={activeQueue?.leaguePoints}
          wins={activeQueue?.wins}
          losses={activeQueue?.losses}
        />

        <DecayStatusCard data={data} queueConfig={queueConfig} />

        <div className="grid grid-cols-3 gap-3">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-site-contrast/10 bg-site-canvas/60 px-3.5 py-3"
            >
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-site-dim">
                {stat.label}
              </p>
              <p className="mt-1 truncate text-sm font-semibold text-site-text">
                {stat.value}
              </p>
              {stat.hint ? (
                <p className="mt-0.5 truncate text-xs text-site-muted">{stat.hint}</p>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function CachedAccountPicker({
  players,
  query,
  onSelect,
  visible,
}: {
  players: SavedPlayerGroup[];
  query: string;
  onSelect: (player: SavedPlayerGroup) => void;
  visible: boolean;
}) {
  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return players.slice(0, 6);

    return players
      .filter((player) => {
        const full = `${player.gameName}#${player.tagLine}`.toLowerCase();
        return (
          full.includes(normalized) ||
          player.gameName.toLowerCase().includes(normalized) ||
          player.tagLine.toLowerCase().includes(normalized)
        );
      })
      .slice(0, 6);
  }, [players, query]);

  if (!visible || filtered.length === 0) return null;

  return (
    <div className="absolute left-0 right-0 top-[calc(100%+0.35rem)] z-20 overflow-hidden rounded-xl border border-site-contrast/10 bg-site-canvas/98 shadow-2xl shadow-black/40 backdrop-blur-xl">
      <ul className="max-h-48 overflow-y-auto py-1">
        {filtered.map((player) => {
          const tier = getSavedTier(player.representative.cachedData);
          const theme = getTierTheme(tier);
          return (
            <li key={`${player.gameName}#${player.tagLine}|${player.region}`}>
              <button
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => onSelect(player)}
                className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition hover:bg-site-accent/8"
              >
                <Image
                  src={getRankEmblemUrl(tier)}
                  width={32}
                  height={32}
                  alt=""
                  aria-hidden
                  className="h-8 w-8 shrink-0 object-contain"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-site-text">
                    {player.gameName}
                    <span className="text-site-accent">#{player.tagLine}</span>
                  </p>
                  <p className="text-xs" style={{ color: `color-mix(in srgb, var(--site-text) var(--site-rank-mix), ${theme.accent})` }}>
                    {player.region} · {formatTier(tier)}
                  </p>
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export type DecayCalculatorProps = {
  /** Queue tracked by this page instance */
  initialQueueMode?: DecayQueueMode;
  /** When more than one, a queue switcher is shown (e.g. Solo / Flex) */
  allowedQueueModes?: DecayQueueMode[];
  title?: string;
  subtitle?: string;
  badge?: string;
};

export default function DecayCalculator({
  initialQueueMode = 'solo',
  allowedQueueModes = ['solo'],
  title = 'LoL Decay Calculator',
  subtitle = 'Free ranked decay calculator for Diamond, Master, and Challenger.',
  badge = 'Diamond+',
}: DecayCalculatorProps) {
  const [queueMode, setQueueMode] = useState<DecayQueueMode>(initialQueueMode);
  const queueConfig = DECAY_QUEUE_CONFIG[queueMode];
  const [accounts, setAccounts] = useState<SavedDecayAccount[]>([]);
  const [selectedPuuid, setSelectedPuuid] = useState<string | null>(null);
  const [activeData, setActiveData] = useState<DecayApiResponse | null>(null);
  const [gameName, setGameName] = useState('');
  const [tagLine, setTagLine] = useState('');
  const [region, setRegion] = useState<RiotRegion>('NA');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nameFocused, setNameFocused] = useState(false);
  const [tagFocused, setTagFocused] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const saved = loadSavedAccounts();
    setAccounts(saved);
    const forQueue = saved.filter(
      (a) => (a.queueMode ?? a.cachedData.queueMode ?? 'solo') === queueMode
    );
    if (forQueue.length > 0) {
      const first = forQueue[0];
      setSelectedPuuid(first.puuid);
      setActiveData(first.cachedData);
      setGameName(first.gameName);
      setTagLine(first.tagLine);
      setRegion(first.region);
    } else {
      setSelectedPuuid(null);
      setActiveData(null);
    }
  }, [queueMode]);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!formRef.current?.contains(event.target as Node)) {
        setNameFocused(false);
        setTagFocused(false);
      }
    }

    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, []);

  const fetchDecay = async (
    params: URLSearchParams,
    options?: { refresh?: boolean; account?: SavedDecayAccount }
  ) => {
    const response = await fetch(`/api/decay?${params.toString()}`);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error ?? 'Could not fetch player data');
    }

    const typed = data as DecayApiResponse;
    const regionValue = (params.get('region') ?? options?.account?.region ?? region) as RiotRegion;

    if (options?.refresh && options.account) {
      const updated = updateCachedData(options.account.puuid, typed);
      setAccounts(updated);
    } else {
      const updated = saveAccountFromResponse(typed, regionValue);
      setAccounts(updated);
    }

    setSelectedPuuid(typed.puuid);
    setActiveData(typed);
    setGameName(typed.gameName);
    setTagLine(typed.tagLine);
    setRegion(regionValue);
    return typed;
  };

  const applyCachedAccount = (account: SavedDecayAccount) => {
    setError(null);
    setGameName(account.gameName);
    setTagLine(account.tagLine);
    setRegion(account.region);
    setSelectedPuuid(account.puuid);
    setActiveData(account.cachedData);
    setNameFocused(false);
    setTagFocused(false);
  };

  const syncSavedPlayer = async (player: {
    puuid: string;
    gameName: string;
    tagLine: string;
    region: RiotRegion;
  }) => {
    setError(null);
    setGameName(player.gameName);
    setTagLine(player.tagLine);
    setRegion(player.region);
    setNameFocused(false);
    setTagFocused(false);
    setLoading(true);

    const existing = accounts.find(
      (account) =>
        account.puuid === player.puuid &&
        (account.queueMode ?? account.cachedData.queueMode ?? 'solo') === queueMode
    );

    try {
      const params = new URLSearchParams({
        gameName: player.gameName,
        tagLine: player.tagLine,
        region: player.region,
        queue: queueMode,
      });
      await fetchDecay(
        params,
        existing ? { refresh: true, account: existing } : undefined
      );
    } catch (err) {
      if (existing) {
        applyCachedAccount(existing);
      }
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setLoading(true);
    setNameFocused(false);
    setTagFocused(false);

    const trimmedName = gameName.trim();
    const trimmedTag = tagLine.trim();

    const cachedMatch = accounts.find(
      (account) =>
        account.gameName.toLowerCase() === trimmedName.toLowerCase() &&
        account.tagLine.toLowerCase() === trimmedTag.toLowerCase() &&
        account.region === region &&
        (account.queueMode ?? account.cachedData.queueMode ?? 'solo') === queueMode
    );

    if (cachedMatch) {
      applyCachedAccount(cachedMatch);
      setLoading(false);
      return;
    }

    try {
      const params = new URLSearchParams({
        gameName: trimmedName,
        tagLine: trimmedTag,
        region,
        queue: queueMode,
      });
      await fetchDecay(params);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    const account = accounts.find(
      (a) =>
        a.puuid === selectedPuuid &&
        (a.queueMode ?? a.cachedData.queueMode ?? 'solo') === queueMode
    );
    if (!account) return;

    setError(null);
    setRefreshing(true);

    try {
      const params = new URLSearchParams({
        gameName: account.gameName,
        tagLine: account.tagLine,
        region: account.region,
        queue: queueMode,
      });
      await fetchDecay(params, { refresh: true, account });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to refresh');
    } finally {
      setRefreshing(false);
    }
  };

  const savedPlayers = useMemo(
    () =>
      groupSavedAccounts(accounts, {
        modes: allowedQueueModes,
        preferQueue: queueMode,
      }),
    [accounts, allowedQueueModes, queueMode]
  );

  const tagSuggestions = useMemo(() => {
    const normalizedName = gameName.trim().toLowerCase();
    if (!normalizedName) return [];

    return savedPlayers.filter(
      (player) => player.gameName.toLowerCase() === normalizedName
    );
  }, [savedPlayers, gameName]);

  return (
    <div className="min-h-screen bg-site-canvas">
      <Navigation />
      <SideRailAds />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 text-sm text-site-dim">
              {badge}
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-site-text sm:text-4xl">
              {title}
            </h1>
          </div>
          <p className="max-w-md text-sm text-site-muted sm:text-right">{subtitle}</p>
        </div>

        {allowedQueueModes.length > 1 ? (
          <div className="mb-5 flex flex-wrap gap-2">
            {allowedQueueModes.map((mode) => {
              const cfg = DECAY_QUEUE_CONFIG[mode];
              const active = mode === queueMode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setQueueMode(mode)}
                  className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
                    active
                      ? 'border-site-accent/50 bg-site-accent/12 text-site-text'
                      : 'border-site-contrast/10 bg-site-surface/80 text-site-muted hover:border-site-accent/40'
                  }`}
                >
                  {cfg.label}
                </button>
              );
            })}
          </div>
        ) : null}

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(300px,380px)_1fr] lg:gap-6">
          <section className="rounded-[1.5rem] border border-site-contrast/10 bg-site-surface/90 p-5 shadow-[0_20px_60px_rgba(0,0,0,0.28)] backdrop-blur-sm">
            <form ref={formRef} onSubmit={handleSearch} className="space-y-4">
              <div className="relative">
                <label className="mb-1.5 block text-xs font-medium text-site-muted">
                  Name
                </label>
                <input
                  value={gameName}
                  onChange={(e) => setGameName(e.target.value)}
                  onFocus={() => setNameFocused(true)}
                  placeholder="Faker"
                  autoComplete="off"
                  required
                  className="w-full rounded-xl border border-site-contrast/10 bg-site-canvas/90 px-3.5 py-3 text-sm text-site-text outline-none transition placeholder:text-site-dim focus:border-site-accent/60 focus:ring-2 focus:ring-site-accent/15"
                />
                <CachedAccountPicker
                  players={savedPlayers}
                  query={gameName}
                  visible={nameFocused}
                  onSelect={(player) => {
                    void syncSavedPlayer(player);
                  }}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="relative">
                  <label className="mb-1.5 block text-xs font-medium text-site-muted">
                    Tag
                  </label>
                  <input
                    value={tagLine}
                    onChange={(e) => setTagLine(e.target.value)}
                    onFocus={() => setTagFocused(true)}
                    placeholder="KR1"
                    autoComplete="off"
                    required
                    className="w-full rounded-xl border border-site-contrast/10 bg-site-canvas/90 px-3.5 py-3 text-sm text-site-text outline-none transition placeholder:text-site-dim focus:border-site-accent/60 focus:ring-2 focus:ring-site-accent/15"
                  />
                  {tagFocused && tagSuggestions.length > 0 ? (
                    <div className="absolute left-0 right-0 top-[calc(100%+0.35rem)] z-20 overflow-hidden rounded-xl border border-site-contrast/10 bg-site-canvas/98 shadow-2xl backdrop-blur-xl">
                      <ul className="py-1">
                        {tagSuggestions.map((player) => (
                          <li key={player.puuid}>
                            <button
                              type="button"
                              onMouseDown={(event) => event.preventDefault()}
                              onClick={() => {
                                void syncSavedPlayer(player);
                              }}
                              className="flex w-full items-center justify-between px-3 py-2 text-left text-sm transition hover:bg-site-accent/8"
                            >
                              <span className="text-site-text">#{player.tagLine}</span>
                              <span className="text-xs text-site-muted">{player.region}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-site-muted">
                    Region
                  </label>
                  <select
                    value={region}
                    onChange={(e) => setRegion(e.target.value as RiotRegion)}
                    className="w-full rounded-xl border border-site-contrast/10 bg-site-canvas/90 px-3.5 py-3 text-sm text-site-text outline-none transition focus:border-site-accent/60 focus:ring-2 focus:ring-site-accent/15"
                  >
                    {VALID_REGIONS.map((value) => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-full bg-site-accent px-4 py-3 text-sm font-semibold text-site-on-accent transition hover:bg-site-text disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? 'Loading...' : 'Look up'}
              </button>

              {error ? (
                <div className="rounded-xl border border-site-error/20 bg-site-error/8 px-3 py-2.5 text-sm text-site-error-text">
                  {error}
                </div>
              ) : null}

              {accounts.filter(
                (a) => (a.queueMode ?? a.cachedData.queueMode ?? 'solo') === queueMode
              ).length > 0 ? (
                <div className="flex flex-wrap gap-1.5 pt-1">
                {accounts
                  .filter(
                    (a) =>
                      (a.queueMode ?? a.cachedData.queueMode ?? 'solo') === queueMode
                  )
                  .slice(0, 6)
                  .map((account) => {
                  const isActive = account.puuid === selectedPuuid;
                  const tier = getSavedTier(account.cachedData);
                  return (
                    <button
                      key={`${account.puuid}:${account.queueMode ?? 'solo'}`}
                      type="button"
                      onClick={() => applyCachedAccount(account)}
                      className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1.5 text-xs transition ${
                        isActive
                          ? 'border-site-accent/50 bg-site-accent/12 text-site-text'
                          : 'border-site-contrast/10 bg-site-canvas/70 text-site-muted hover:border-site-accent/40 hover:text-site-text'
                      }`}
                    >
                      <Image
                        src={getRankEmblemUrl(tier)}
                        width={24}
                        height={24}
                        alt=""
                        aria-hidden
                        className="h-6 w-6 object-contain"
                      />
                      {account.gameName}
                      <span className="text-site-accent">#{account.tagLine}</span>
                    </button>
                  );
                })}
                </div>
              ) : null}
            </form>
          </section>

          <ResultsPanel
            data={activeData}
            queueConfig={queueConfig}
            refreshing={refreshing}
            onRefresh={handleRefresh}
          />
        </div>

        <details className="mt-6 rounded-xl border border-site-contrast/10 bg-site-surface/40 px-4 py-3">
          <summary className="cursor-pointer text-sm font-medium text-site-muted hover:text-site-text">
            How decay is calculated
          </summary>
          <div className="mt-3 grid gap-2 pb-1 text-sm text-site-muted sm:grid-cols-2">
            {queueConfig.ruleset === 'tft' ? (
              <>
                <p>Master: bank up to 14 games, −50 LP per idle day.</p>
                <p>Grandmaster: −150 LP/day · Challenger: −250 LP/day.</p>
                <p>Based on your latest ~20 TFT ranked games (queue 1100).</p>
                <p>Diamond and below do not decay in TFT.</p>
              </>
            ) : (
              <>
                <p>Diamond: 28 initial days, +7 per game, max 28, −50 LP/day.</p>
                <p>Master+: 14 initial days, +1 per game, max 14, −75 LP/day.</p>
                <p>
                  Based on your latest ~20 {queueConfig.label} games (queue{' '}
                  {queueConfig.matchQueueId}).
                </p>
                <p>Refresh syncs rank, Riot ID, and match history from Riot.</p>
              </>
            )}
          </div>
        </details>
      </main>

      <footer className="mt-10 border-t border-site-contrast/10 py-6 text-center text-xs text-site-dim">
        <div className="mb-3">
          <SupportButton />
        </div>
        <p>© {new Date().getFullYear()} LoL Season Timer · Not affiliated with Riot Games</p>
      </footer>
    </div>
  );
}
