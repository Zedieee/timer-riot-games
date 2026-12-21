import Image from 'next/image';
import { Button } from '@/app/design-system/controls';
import { formatRankLabel, getRankEmblemUrl, isApexTier } from '@/lib/decay/rankAssets';
import type { DecayApiResponse, DecayResult } from '@/lib/decay/types';
import type { DecayQueueConfig } from '@/lib/decay/queues';
import styles from './Decay.module.css';

function formatDate(timestamp: number) {
  return new Date(timestamp).toLocaleString('en-US', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

function elapsed(days: number) {
  if (!Number.isFinite(days)) return 'Unavailable';
  if (days === 0) return 'Today';
  return days === 1 ? '1 day ago' : days + ' days ago';
}

// Older saved results can contain a risk estimate even when Riot history failed.
function trustedEstimate(data: DecayApiResponse) {
  return data.historyStatus === 'complete' || data.decay?.isDecayEligible === false ? data.decay : null;
}

function BankDial({ decay }: { decay?: DecayResult }) {
  const progress = decay && decay.maxBankedDays > 0
    ? Math.round(100 * decay.bankedDays / decay.maxBankedDays) : 0;
  return (
    <svg viewBox="0 0 144 144" className={styles.dial} aria-hidden="true" fill="none" stroke="currentColor">
      <circle cx="72" cy="72" r="70" opacity=".2" />
      <circle cx="72" cy="72" r="63" pathLength="60" strokeWidth="4" strokeDasharray=".12 .88" opacity=".65" />
      <circle cx="72" cy="72" r="54" opacity=".25" strokeWidth="4" />
      {decay ? (
        <>
          <circle cx="72" cy="72" r="54" pathLength="100" strokeWidth="5"
            strokeDasharray={progress + ' 100'} transform="rotate(-90 72 72)" />
          <text x="72" y="80" textAnchor="middle" fill="currentColor" stroke="none">{decay.bankedDays}</text>
          <text x="72" y="98" textAnchor="middle" fill="currentColor" stroke="none">{decay.bankedDays === 1 ? 'day' : 'days'}</text>
        </>
      ) : (
        <g strokeWidth="2" strokeLinejoin="round">
          <path d="M48 41h48M48 103h48M53 41v7c0 15 19 17 19 24s-19 9-19 24v7M91 41v7c0 15-19 17-19 24s19 9 19 24v7" />
          <path fill="currentColor" d="M60 53h24L72 65ZM59 97l13-10 13 10Z" />
          <path strokeDasharray="2 3" d="M72 72v14" />
        </g>
      )}
    </svg>
  );
}

function statusCopy(data: DecayApiResponse, queue: DecayQueueConfig) {
  const decay = trustedEstimate(data);
  if (!decay) {
    const why = data.historyStatus === 'empty' ? 'No ranked matches in the available history.'
      : data.historyStatus === 'partial' ? 'Riot returned incomplete match history.'
        : 'Refresh to check for current match history.';
    return { title: 'Decay estimate unavailable', detail: why + ' Check your banked days in the Riot client.' };
  }
  if (!decay.isDecayEligible) {
    return {
      title: 'No decay risk',
      detail: 'Ranked decay only applies to ' + (queue.ruleset === 'tft' ? 'Master' : 'Diamond') + ' and above.',
    };
  }
  if (decay.isCurrentlyDecaying) {
    return {
      title: 'Decay risk estimated',
      detail: 'Check your bank in the Riot client. Play a ' + queue.playNoun + ' to bank protection.',
    };
  }
  return {
    title: 'Estimated protection',
    detail: 'The Riot client shows your actual bank. This estimate uses your recent ranked games.',
  };
}

export function DecayResults({ data, queue, busy, onRefresh }: {
  data: DecayApiResponse | null;
  queue: DecayQueueConfig;
  busy: boolean;
  onRefresh: () => void;
}) {
  if (!data) {
    return (
      <div className={styles.empty}>
        <BankDial />
        <h2 aria-live="polite">{busy ? 'Checking ranked history…' : 'How long is your rank protected?'}</h2>
        <p>Look up a Riot ID to see estimated banked days, LP at risk and the latest {queue.label} activity.</p>
      </div>
    );
  }

  const rank = data.rankData.find(entry => entry.queueType === queue.rankQueueType);
  const decay = trustedEstimate(data);
  const bank = decay?.isDecayEligible ? decay : null;
  const status = statusCopy(data, queue);
  const rankLabel = rank ? formatRankLabel(rank.tier, rank.rank) : 'Unranked';
  return (
    <>
      <div className={styles.row}>
        <div>
          <h2>{data.gameName}<span className={styles.accent}>#{data.tagLine}</span></h2>
          <p className={styles.note}>{data.region} · {data.regionServer} · Synced {formatDate(data.fetchedAt)}</p>
        </div>
        <Button appearance="secondary" onClick={onRefresh} loading={busy}>{busy ? 'Syncing…' : 'Refresh'}</Button>
      </div>
      <div className={styles.rank}>
        {rank && <Image src={getRankEmblemUrl(rank.tier)} width={84} height={84} alt="" />}
        <div>
          <p className={styles.label}>Rank · {queue.label}</p>
          <strong>{rankLabel}</strong>
        </div>
        {rank && (
          <div className={styles.lp}>
            <strong>{rank.leaguePoints} LP</strong>
            <p className={styles.note}>{rank.wins}W · {rank.losses}L</p>
            {!isApexTier(rank.tier) && <progress aria-label="Division LP" value={Math.max(0, rank.leaguePoints)} max="100" />}
          </div>
        )}
      </div>
      <div className={styles.protection} data-risk={bank?.isCurrentlyDecaying}>
        {bank && <BankDial decay={bank} />}
        <div>
          <div role="status">
            <span className="sr-only">{data.gameName}#{data.tagLine} · {queue.label} · {rankLabel}. </span>
            <h3>{status.title}</h3>
            {bank && <p>{bank.bankedDays} / {bank.maxBankedDays} days protected · {Math.round(100 * bank.bankedDays / bank.maxBankedDays)}%</p>}
          </div>
          <p className={styles.note}>{status.detail}</p>
        </div>
      </div>
      <dl className={styles.stats}>
        <div>
          <dt>Last ranked</dt>
          <dd>{decay?.lastMatchAt ? elapsed(decay.daysSinceLastGame) : 'Unavailable'}
            {decay?.lastMatchAt ? <small>{formatDate(decay.lastMatchAt)}</small> : null}
          </dd>
        </div>
        <div><dt>Loss per decay</dt><dd>{bank ? bank.lpLossPerDecay + ' LP' : decay ? 'N/A' : 'Unavailable'}</dd></div>
        <div><dt>Matches found</dt><dd>{data.matchHistory.length}</dd></div>
      </dl>
    </>
  );
}

export function DecayRules({ queue }: { queue: DecayQueueConfig }) {
  return (
    <details className={styles.rules}>
      <summary>How decay is calculated</summary>
      <div>
        {queue.ruleset === 'tft' ? (
          <>
            <p>Master: bank up to 14 games, −50 LP per idle day.</p>
            <p>Grandmaster: −150 LP/day · Challenger: −250 LP/day.</p>
            <p>Diamond and below do not decay in TFT.</p>
          </>
        ) : (
          <>
            <p>Diamond: 28 initial days, +7 per game, max 28, −50 LP/day.</p>
            <p>Master+: 14 initial days, +1 per game, max 14, −75 LP/day.</p>
          </>
        )}
        <p>Based on recent {queue.label} games (queue {queue.matchQueueId}).</p>
        <p>Refresh syncs rank, Riot ID, and match history from Riot.</p>
      </div>
    </details>
  );
}
