'use client';

import Image from 'next/image';
import {
  formatRankLabel,
  getRankEmblemUrl,
  getTierTheme,
  isApexTier,
} from '@/lib/decay/rankAssets';

type RankEmblemProps = {
  tier: string | null | undefined;
  rank?: string;
  leaguePoints?: number;
  wins?: number;
  losses?: number;
  compact?: boolean;
};

export default function RankEmblem({
  tier,
  rank = '',
  leaguePoints = 0,
  wins,
  losses,
  compact = false,
}: RankEmblemProps) {
  const theme = getTierTheme(tier);
  const emblemUrl = getRankEmblemUrl(tier);
  const rankLabel = formatRankLabel(tier, rank);
  const lpPercent = Math.max(0, Math.min(100, leaguePoints));
  const apex = isApexTier(tier);

  if (!tier) {
    return (
      <div className="flex items-center gap-4 rounded-2xl border border-site-contrast/10 bg-site-canvas/70 p-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-site-contrast/10 bg-site-surface text-sm text-site-dim">
          ?
        </div>
        <div>
          <p className="text-lg font-semibold text-site-text">No solo queue rank</p>
          <p className="text-sm text-site-muted">No ranked solo data for this season</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-site-contrast/10 bg-gradient-to-r ${theme.gradient} to-site-canvas/80 ${
        compact ? 'p-4' : 'p-5'
      }`}
    >
      <div
        className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full blur-3xl"
        style={{ backgroundColor: theme.glow }}
      />

      <div className="relative flex items-center gap-5 sm:gap-6">
        <div
          className={`relative flex shrink-0 items-center justify-center ${
            compact ? 'h-28 w-28' : 'h-36 w-36 sm:h-44 sm:w-44'
          }`}
        >
          <div
            className="absolute inset-0 rounded-full blur-2xl"
            style={{ backgroundColor: theme.glow }}
          />

          <Image
            src={emblemUrl}
            width={96}
            height={96}
            alt={rankLabel}
            className="relative z-10 h-full w-full object-contain drop-shadow-[0_12px_32px_rgba(0,0,0,0.55)]"
          />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-site-dim">
            Solo queue rank
          </p>
          <h3
            className="mt-1 text-2xl font-bold tracking-tight sm:text-[1.75rem]"
            style={{ color: `color-mix(in srgb, var(--site-text) var(--site-rank-mix), ${theme.accent})` }}
          >
            {rankLabel}
          </h3>

          <div className="mt-3 flex items-end justify-between gap-3">
            <div>
              <p className="text-3xl font-bold leading-none text-site-text">{leaguePoints}</p>
              <p className="mt-1 text-xs uppercase tracking-wide text-site-muted">League Points</p>
            </div>

            {typeof wins === 'number' && typeof losses === 'number' ? (
              <div className="rounded-full border border-site-contrast/10 bg-site-canvas/60 px-3 py-1.5 text-xs text-site-muted">
                <span className="font-semibold text-site-positive">{wins}W</span>
                <span className="mx-1 text-site-dim">·</span>
                <span className="font-semibold text-site-error">{losses}L</span>
              </div>
            ) : null}
          </div>

          {!apex ? (
            <div className="mt-3">
              <div className="mb-1.5 flex justify-between text-[10px] uppercase tracking-wide text-site-dim">
                <span>Division LP</span>
                <span>{lpPercent}/100</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-site-canvas">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${lpPercent}%`,
                    background: `linear-gradient(90deg, ${theme.accent}99, ${theme.accent})`,
                    boxShadow: `0 0 12px ${theme.glow}`,
                  }}
                />
              </div>
            </div>
          ) : (
            <p className="mt-3 text-xs text-site-muted">
              Apex tier · relative ladder position
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
