import Image from 'next/image';
import { useState } from 'react';
import { Button, ChoiceGroup, InputField, SelectField } from '@/app/design-system/controls';
import { Badge } from '@/app/design-system/feedback';
import { VALID_REGIONS } from '@/lib/decay/regions';
import { DECAY_QUEUE_CONFIG, type DecayQueueConfig, type DecayQueueMode } from '@/lib/decay/queues';
import { formatRankLabel, getRankEmblemUrl } from '@/lib/decay/rankAssets';
import type { SavedPlayerGroup } from '@/lib/decay/storage';
import type { SavedDecayAccount } from '@/lib/decay/types';
import styles from './Decay.module.css';

export type Player = Pick<SavedDecayAccount, 'gameName' | 'tagLine' | 'region'>;

function PlayerLabel({ account }: { account: SavedDecayAccount }) {
  const { gameName, tagLine, region, cachedData, queueMode } = account;
  const queue = DECAY_QUEUE_CONFIG[queueMode];
  const rank = cachedData.rankData.find(r => r.queueType === queue.rankQueueType);
  const tier = rank?.tier ?? cachedData.decay?.tier;
  return (
    <>
      {tier && <Image src={getRankEmblemUrl(tier)} width={36} height={36} alt="" />}
      <span>
        {gameName}<span className={styles.accent}>#{tagLine}</span>
        <small>{region} · {queue.label} · {formatRankLabel(tier, rank?.rank ?? '')}</small>
      </span>
    </>
  );
}

export function SavedAccounts({ accounts, selected, busy, onSelect }: {
  accounts: SavedDecayAccount[];
  selected: SavedDecayAccount | null;
  busy: boolean;
  onSelect: (account: SavedDecayAccount) => void;
}) {
  if (!accounts.length) return null;
  return (
    <section className={styles.saved} aria-label="Saved accounts">
      <p className={styles.label}>Saved on this device</p>
      <div className={styles.list}>
        {accounts.map(account => (
          <button key={account.puuid} type="button" disabled={busy}
            aria-pressed={selected === account} onClick={() => onSelect(account)}>
            <PlayerLabel account={account} />
          </button>
        ))}
      </div>
    </section>
  );
}

export function DecaySearch({ player, onChange, suggestions, queue, modes, onQueue, onLookup, busy, searching }: {
  player: Player;
  onChange: (next: Player) => void;
  suggestions: SavedPlayerGroup[];
  queue: DecayQueueConfig;
  modes: DecayQueueMode[];
  onQueue: (mode: DecayQueueMode) => void;
  onLookup: (player: Player, action: 'search' | 'suggestion') => void;
  busy: boolean;
  searching: boolean;
}) {
  const [open, setOpen] = useState<'name' | 'tag' | null>(null);
  const query = player.gameName.trim().toLowerCase();
  const matches = suggestions.filter(p => open === 'tag'
    ? p.gameName.toLowerCase() === query
    : (p.gameName + '#' + p.tagLine).toLowerCase().includes(query));

  function suggestionsFor(field: 'name' | 'tag') {
    if (open !== field || busy || !matches.length) return null;
    return (
      <div className={styles.list + ' ' + styles.picker} role="group" aria-label="Saved Riot IDs">
        {matches.map(p => (
          <button type="button" key={p.puuid} onMouseDown={event => event.preventDefault()}
            onClick={() => {
              setOpen(null);
              onLookup(p, 'suggestion');
            }}>
            {field === 'name' ? <PlayerLabel account={p.representative} /> : '#' + p.tagLine + ' · ' + p.region}
          </button>
        ))}
      </div>
    );
  }

  return (
    <form className={styles.form} onSubmit={event => {
      event.preventDefault();
      setOpen(null);
      onLookup(player, 'search');
    }} onKeyDown={event => {
      if (event.key === 'Escape' && open) {
        event.currentTarget.querySelector<HTMLInputElement>(open === 'tag' ? '[name=tagLine]' : '[name=gameName]')?.focus();
        setOpen(null);
      }
    }}>
      <div className={styles.row}>
        <h2>Player lookup</h2>
        {modes.length === 1 && <Badge tone="game">{queue.label}</Badge>}
      </div>
      {modes.length > 1 && <ChoiceGroup label="Ranked queue" hideLabel value={queue.mode}
        options={modes.map(mode => ({ value: mode, label: DECAY_QUEUE_CONFIG[mode].label, disabled: busy }))}
        onChange={onQueue} />}
      <div className={styles.field} onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(null);
      }}>
        <InputField label="Riot ID" name="gameName" placeholder="Game name" autoComplete="off" required
          value={player.gameName} readOnly={busy} onFocus={() => setOpen('name')}
          onChange={event => {
            setOpen('name');
            onChange({ ...player, gameName: event.target.value });
          }} />
        {suggestionsFor('name')}
      </div>
      <div className={styles.pair}>
        <div className={styles.field} onBlur={event => {
          if (!event.currentTarget.contains(event.relatedTarget)) setOpen(null);
        }}>
          <InputField label="Tag" name="tagLine" placeholder="NA1" autoComplete="off" required
            value={player.tagLine} readOnly={busy} onFocus={() => setOpen('tag')}
            onChange={event => onChange({ ...player, tagLine: event.target.value })} />
          {suggestionsFor('tag')}
        </div>
        <SelectField label="Region" value={player.region} disabled={busy}
          onChange={event => onChange({ ...player, region: event.target.value as Player['region'] })}>
          {VALID_REGIONS.map(value => <option key={value}>{value}</option>)}
        </SelectField>
      </div>
      <Button type="submit" loading={searching} disabled={busy && !searching}>
        {searching ? 'Looking up player…' : 'Check decay'}
      </Button>
    </form>
  );
}
