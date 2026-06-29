// Compact (~5KB) set metadata derived from Riot's client by CommunityDragon.
// Maps internal set core names (e.g. "TFTSet17") to display names ("Space Gods").
const TFT_SETS_DATA_URL =
  'https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/tftsets.json';

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

interface TftSetMetadata {
  SetCoreName?: string;
  SetDisplayName?: string;
}

interface TftSetsResponse {
  LCTFTModeData?: {
    mActiveSets?: TftSetMetadata[];
  };
}

/**
 * Fetch the official TFT set display names keyed by set number. Returns an
 * empty map on any failure so callers can fall back to the in-code map.
 */
export async function fetchTftSetNames(): Promise<Record<number, string>> {
  const response = await fetch(TFT_SETS_DATA_URL, {
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'application/json',
    },
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(`CommunityDragon tftsets request failed: ${response.status}`);
  }

  const data = (await response.json()) as TftSetsResponse;
  const activeSets = data.LCTFTModeData?.mActiveSets ?? [];
  const names: Record<number, string> = {};

  for (const entry of activeSets) {
    const coreName = entry.SetCoreName ?? '';
    const match = coreName.match(/TFTSet(\d+)/i);
    if (!match) {
      continue;
    }

    const setNumber = Number(match[1]);
    const displayName = entry.SetDisplayName?.trim();
    if (displayName) {
      names[setNumber] = displayName;
    }
  }

  return names;
}
