import { NextRequest, NextResponse } from 'next/server';
import { isCronAuthorized } from '@/lib/cron-auth';
import { syncPatchSchedules } from '@/lib/riot/sync-schedules';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  if (!isCronAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { lol, tft } = await syncPatchSchedules();

    return NextResponse.json({
      message: 'Patch schedules synced from Riot support / wiki Annual Cycle',
      lol: {
        changed: lol.changed,
        updatedAt: lol.updatedAt,
        source: lol.source ?? null,
        sourceUrl: lol.sourceUrl ?? null,
        skippedDueToManualLock: lol.skippedDueToManualLock ?? false,
        startDate: lol.season?.startDate ?? null,
        endDate: lol.season?.endDate ?? null,
        seasonName: lol.season?.seasonName ?? null,
        splits: lol.season?.splits.length ?? 0,
      },
      tft: {
        changed: tft.changed,
        updatedAt: tft.updatedAt,
        sets: tft.sets,
      },
    });
  } catch (error) {
    console.error('❌ Error syncing patch schedules:', error);
    return NextResponse.json(
      {
        error: 'Failed to sync patch schedules',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
