'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { groupSavedAccounts, loadSavedAccounts, saveAccountFromResponse, updateCachedData } from '@/lib/decay/storage';
import { DECAY_QUEUE_CONFIG, type DecayQueueMode } from '@/lib/decay/queues';
import type { DecayApiResponse, SavedDecayAccount } from '@/lib/decay/types';
import layout from '../design-system/legacy-layout.module.css';
import { Alert } from '../design-system/feedback';
import SideRailAds from './SideRailAds';
import { DecaySearch, SavedAccounts, type Player } from './decay/DecaySearch';
import { DecayResults, DecayRules } from './decay/DecayResults';
import tracker from './CutoffTracker.module.css';
import styles from './decay/Decay.module.css';

export type DecayCalculatorProps = {
  initialQueueMode?: DecayQueueMode;
  allowedQueueModes?: DecayQueueMode[];
  title?: string;
  subtitle?: string;
  badge?: string;
};

function forQueue(accounts: SavedDecayAccount[], mode: DecayQueueMode) {
  return accounts.filter(a => (a.queueMode ?? a.cachedData.queueMode ?? 'solo') === mode);
}

export default function DecayCalculator({
  initialQueueMode = 'solo',
  allowedQueueModes = ['solo'],
  title = 'LoL Decay Calculator',
  subtitle = 'Free ranked decay calculator for Diamond, Master, and Challenger.',
  badge = 'Diamond+',
}: DecayCalculatorProps) {
  const [mode, setMode] = useState(initialQueueMode);
  const [accounts, setAccounts] = useState<SavedDecayAccount[]>([]);
  const [selected, setSelected] = useState<SavedDecayAccount | null>(null);
  const [player, setPlayer] = useState<Player>({ gameName: '', tagLine: '', region: 'NA' });
  const [pending, setPending] = useState<'search' | 'refresh' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const results = useRef<HTMLElement>(null);
  const queue = DECAY_QUEUE_CONFIG[mode];
  const tft = queue.ruleset === 'tft';
  const saved = forQueue(accounts, mode);

  // Only move to results after an explicit lookup, never on load or queue changes.
  function showResult(account: SavedDecayAccount) {
    select(account);
    requestAnimationFrame(() => {
      const target = results.current;
      if (target && window.matchMedia('(max-width: 880px)').matches) {
        target.focus({ preventScroll: true });
        target.scrollIntoView({ block: 'start', behavior: 'instant' });
      }
    });
  }

  function select(account: SavedDecayAccount | null) {
    setSelected(account);
    setError(null);
    if (account) {
      const { gameName, tagLine, region } = account;
      setPlayer({ gameName, tagLine, region });
    }
  }

  useEffect(() => {
    const local = loadSavedAccounts();
    setAccounts(local);
    select(forQueue(local, initialQueueMode)[0] ?? null);
  }, [initialQueueMode]);

  function changeQueue(next: DecayQueueMode) {
    if (pending) return;
    const local = loadSavedAccounts();
    setMode(next);
    setAccounts(local);
    select(forQueue(local, next)[0] ?? null);
  }

  async function lookup(input: Player, action: 'search' | 'suggestion' | 'refresh') {
    if (pending) return;
    const gameName = input.gameName.trim();
    const tagLine = input.tagLine.trim();
    const { region } = input;
    const existing = saved.find(a => a.region === region &&
      a.gameName.toLowerCase() === gameName.toLowerCase() &&
      a.tagLine.toLowerCase() === tagLine.toLowerCase());
    if (action === 'search' && existing) {
      showResult(existing);
      return;
    }

    setPending(action === 'refresh' ? 'refresh' : 'search');
    setError(null);
    setPlayer({ gameName, tagLine, region });
    if (action !== 'refresh') setSelected(null);
    try {
      const params = new URLSearchParams({ gameName, tagLine, region, queue: mode });
      const response = await fetch('/api/decay?' + params);
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? 'Could not fetch player data');
      const data = body as DecayApiResponse;
      if (data.queueMode !== mode) throw new Error('Unexpected ranked queue. Please try again.');
      const updated = existing && existing.puuid === data.puuid
        ? updateCachedData(existing.puuid, data)
        : saveAccountFromResponse(data, region);
      setAccounts(updated);
      const result = updated.find(a => a.puuid === data.puuid && a.queueMode === mode && a.region === region);
      if (!result) throw new Error('Saved player unavailable. Please try again.');
      if (action === 'refresh') select(result);
      else showResult(result);
    } catch (err) {
      if (existing) select(existing);
      const message = err instanceof Error ? err.message : 'Could not fetch player data';
      setError(existing ? message + ' Showing the last saved result.' : message);
    } finally {
      setPending(null);
    }
  }

  return (
    <main className={tracker.page} data-game={queue.ruleset}>
      <SideRailAds />
      <header className={tracker.hero}>
        <Image src={tft ? '/tft-arena.webp' : '/design-review/arena.webp'} fill sizes="100vw"
          alt="" loading="eager" className={tracker.banner} />
        <div className={layout.container + ' ' + tracker.intro + ' ' + styles.intro}>
          <div>
            <p className={tracker.game}>{tft ? 'Teamfight Tactics' : 'League of Legends'} · {badge}</p>
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </div>
          <Image className={tracker.emblem} src={tft ? '/ranked-emblems/master.png' : '/ranked-emblems/diamond.png'}
            width={180} height={180} sizes="(max-width: 640px) 80px, 180px" alt="" />
        </div>
      </header>

      <div className={layout.container + ' ' + styles.content}>
        <div className={styles.sidebar}>
          <DecaySearch queue={queue} modes={allowedQueueModes} onQueue={changeQueue}
            player={player} onChange={setPlayer} onLookup={lookup}
            suggestions={groupSavedAccounts(accounts, { modes: allowedQueueModes, preferQueue: mode })}
            busy={!!pending} searching={pending === 'search'} />
          {error && <Alert tone="error" announce="assertive">{error}</Alert>}
          <SavedAccounts accounts={saved} selected={selected} onSelect={showResult} busy={!!pending} />
        </div>
        <section ref={results} tabIndex={-1} className={styles.results} aria-label="Decay estimate" aria-busy={!!pending}>
          <DecayResults data={selected?.cachedData ?? null} queue={queue} busy={!!pending}
            onRefresh={() => selected && lookup(selected, 'refresh')} />
        </section>
        <DecayRules queue={queue} />
      </div>
    </main>
  );
}
