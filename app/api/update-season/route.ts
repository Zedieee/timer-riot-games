import { NextRequest, NextResponse } from 'next/server';
import { getRedisClient } from '../lib/redis';
import { writeLolSeasonToRedis } from '@/lib/riot/season-redis';
import type { LolSplit } from '@/lib/riot/lol-schedule';
import { isServerAuthorized } from '@/lib/server-auth';

export const runtime = 'edge';

function parseSplits(raw: unknown): LolSplit[] | null {
  if (raw == null) return null;
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new Error('splits must be a non-empty array');
  }

  const splits: LolSplit[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') {
      throw new Error('each split must be an object');
    }
    const split = item as Record<string, unknown>;
    const splitNumber = Number(split.splitNumber);
    const startDate = String(split.startDate ?? '');
    const endDate = String(split.endDate ?? '');
    if (!Number.isFinite(splitNumber) || !startDate || !endDate) {
      throw new Error('each split needs splitNumber, startDate, endDate');
    }
    if (isNaN(new Date(startDate).getTime()) || isNaN(new Date(endDate).getTime())) {
      throw new Error(`invalid split dates for split ${splitNumber}`);
    }
    splits.push({
      splitNumber,
      splitName:
        split.splitName == null || split.splitName === ''
          ? null
          : String(split.splitName),
      startDate: new Date(startDate).toISOString(),
      endDate: new Date(endDate).toISOString(),
    });
  }

  return splits.sort((a, b) => a.splitNumber - b.splitNumber);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    if (!isServerAuthorized(request, process.env.UPDATE_API_KEY, body?.apiKey)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }
    const { startDate, endDate, seasonName, manualLock } = body;

    if (!endDate && !startDate && !seasonName && body.splits == null) {
      return NextResponse.json(
        { error: 'Provide at least one of: startDate, endDate, seasonName, splits' },
        { status: 400 }
      );
    }

    let end: Date | null = null;
    if (endDate) {
      end = new Date(endDate);
      if (isNaN(end.getTime())) {
        return NextResponse.json({ error: 'Invalid endDate format' }, { status: 400 });
      }
    }

    let start: Date | null = null;
    if (startDate) {
      start = new Date(startDate);
      if (isNaN(start.getTime())) {
        return NextResponse.json({ error: 'Invalid startDate format' }, { status: 400 });
      }
      if (end && start >= end) {
        return NextResponse.json(
          { error: 'startDate must be before endDate' },
          { status: 400 }
        );
      }
    }

    let splits: LolSplit[] | null = null;
    try {
      splits = parseSplits(body.splits);
    } catch (error) {
      return NextResponse.json(
        { error: error instanceof Error ? error.message : 'Invalid splits' },
        { status: 400 }
      );
    }

    const isDev =
      process.env.NODE_ENV === 'development' &&
      !process.env.KV_REST_API_URL &&
      !process.env.UPSTASH_REDIS_REST_URL;

    if (isDev) {
      return NextResponse.json({
        success: true,
        startDate: start?.toISOString(),
        endDate: end?.toISOString(),
        seasonName: seasonName || undefined,
        splits: splits ?? undefined,
        manualLock: manualLock === true,
        message: 'Season data updated successfully (dev mode - not persisted)',
        devMode: true,
      });
    }

    // Write the LIVE keys that getSeasonData() reads (not the legacy *_date keys).
    // By default leave sync unlocked so the daily wiki Annual Cycle sync can refresh dates.
    // Pass manualLock:true only for an emergency override that must not be overwritten.
    const redis = await getRedisClient();
    await writeLolSeasonToRedis(redis, {
      startDate: start?.toISOString(),
      endDate: end?.toISOString(),
      seasonName: seasonName || undefined,
      splits: splits ?? undefined,
      manualLock: typeof manualLock === 'boolean' ? manualLock : undefined,
    });

    return NextResponse.json({
      success: true,
      startDate: start?.toISOString(),
      endDate: end?.toISOString(),
      seasonName: seasonName || undefined,
      splits: splits ?? undefined,
      manualLock: manualLock === true,
      message:
        manualLock === true
          ? 'Season data updated (manual lock ON — wiki/patch sync will not overwrite)'
          : 'Season data updated (sync still active — wiki Annual Cycle can refresh dates)',
    });
  } catch {
    console.error('Error updating season data');
    return NextResponse.json(
      { error: 'Failed to update season data' },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    message:
      'Use POST to update season data (live Redis keys). Prefer leaving sync unlocked so wiki Annual Cycle stays the source of truth.',
    example: {
      startDate: '2026-01-08T00:00:00Z',
      endDate: '2027-01-08T00:00:00Z',
      seasonName: 'Season 2026',
      splits: [
        {
          splitNumber: 1,
          splitName: 'For Demacia',
          startDate: '2026-01-08T00:00:00Z',
          endDate: '2026-04-29T00:00:00Z',
        },
        {
          splitNumber: 2,
          splitName: 'Pandemonium',
          startDate: '2026-04-29T00:00:00Z',
          endDate: '2026-07-29T00:00:00Z',
        },
        {
          splitNumber: 3,
          splitName: 'Classic',
          startDate: '2026-07-29T00:00:00Z',
          endDate: '2027-01-08T00:00:00Z',
        },
      ],
      manualLock: false,
      apiKey: 'your-secret-key',
    },
    note:
      'Daily sync reads https://wiki.leagueoflegends.com/en-us/{year}_Annual_Cycle. Set manualLock:true only if you need to freeze dates temporarily.',
  });
}
