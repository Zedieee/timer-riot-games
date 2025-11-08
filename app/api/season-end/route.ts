import { NextResponse } from 'next/server';
import { getSeasonData } from '../lib/getSeasonData';

export const runtime = 'edge';

export async function GET() {
  try {
    const data = await getSeasonData();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error in /api/season-end:', error);
    return NextResponse.json(
      { error: 'Failed to get season data' },
      { status: 500 }
    );
  }
}
