import type { DecayQueueMode } from "./queues";
import type { DecayApiResponse, RiotRegion, SavedDecayAccount } from "./types";

const STORAGE_KEY = "lol-decay-tracker-accounts";
const MAX_SAVED_PLAYERS = 8;

const QUEUE_ORDER: DecayQueueMode[] = ["solo", "flex", "tft"];

function accountStorageKey(puuid: string, queueMode: DecayQueueMode): string {
  return `${puuid}:${queueMode}`;
}

function queueModeOf(account: SavedDecayAccount): DecayQueueMode {
  return account.queueMode ?? account.cachedData?.queueMode ?? "solo";
}

/** Keep every queue cache, but cap how many distinct Riot accounts are stored. */
function trimByPlayer(accounts: SavedDecayAccount[]): SavedDecayAccount[] {
  const keep = new Set<string>();
  for (const account of accounts) {
    keep.add(account.puuid);
    if (keep.size >= MAX_SAVED_PLAYERS) break;
  }
  return accounts.filter((account) => keep.has(account.puuid));
}

export type SavedPlayerGroup = {
  puuid: string;
  gameName: string;
  tagLine: string;
  region: RiotRegion;
  regionServer: string;
  queues: DecayQueueMode[];
  /** Newest cache row for this player (any queue). */
  representative: SavedDecayAccount;
};

/** One row per Riot account. Queue caches stay separate underneath. */
export function groupSavedAccounts(accounts: SavedDecayAccount[]): SavedPlayerGroup[] {
  const groups = new Map<string, SavedPlayerGroup>();

  for (const account of accounts) {
    const mode = queueModeOf(account);
    const existing = groups.get(account.puuid);

    if (!existing) {
      groups.set(account.puuid, {
        puuid: account.puuid,
        gameName: account.gameName,
        tagLine: account.tagLine,
        region: account.region,
        regionServer: account.regionServer,
        queues: [mode],
        representative: account,
      });
      continue;
    }

    if (!existing.queues.includes(mode)) {
      existing.queues.push(mode);
    }

    if (account.savedAt >= existing.representative.savedAt) {
      existing.representative = account;
      existing.gameName = account.gameName;
      existing.tagLine = account.tagLine;
      existing.region = account.region;
      existing.regionServer = account.regionServer;
    }
  }

  for (const group of groups.values()) {
    group.queues.sort(
      (a, b) => QUEUE_ORDER.indexOf(a) - QUEUE_ORDER.indexOf(b)
    );
  }

  return [...groups.values()];
}

export function loadSavedAccounts(): SavedDecayAccount[] {
  if (typeof window === "undefined") return [];

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedDecayAccount[];
    if (!Array.isArray(parsed)) return [];
    return parsed.map((account) => ({
      ...account,
      queueMode: account.queueMode ?? account.cachedData?.queueMode ?? "solo",
    }));
  } catch {
    return [];
  }
}

export function saveAccountFromResponse(
  response: DecayApiResponse,
  region: RiotRegion
): SavedDecayAccount[] {
  const accounts = loadSavedAccounts();
  const queueMode = response.queueMode;
  const key = accountStorageKey(response.puuid, queueMode);
  const next: SavedDecayAccount = {
    puuid: response.puuid,
    gameName: response.gameName,
    tagLine: response.tagLine,
    region,
    regionServer: response.regionServer,
    queueMode,
    cachedData: response,
    savedAt: Date.now(),
  };

  const filtered = accounts.filter(
    (a) => accountStorageKey(a.puuid, a.queueMode ?? "solo") !== key
  );
  const updated = trimByPlayer([next, ...filtered]);

  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

export function removeSavedAccount(
  puuid: string,
  queueMode: DecayQueueMode = "solo"
): SavedDecayAccount[] {
  const key = accountStorageKey(puuid, queueMode);
  const updated = loadSavedAccounts().filter(
    (a) => accountStorageKey(a.puuid, a.queueMode ?? "solo") !== key
  );
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

export function updateCachedData(
  puuid: string,
  cachedData: DecayApiResponse
): SavedDecayAccount[] {
  const key = accountStorageKey(puuid, cachedData.queueMode);
  const accounts = loadSavedAccounts().map((account) =>
    accountStorageKey(account.puuid, account.queueMode ?? "solo") === key
      ? {
          ...account,
          gameName: cachedData.gameName,
          tagLine: cachedData.tagLine,
          regionServer: cachedData.regionServer,
          queueMode: cachedData.queueMode,
          cachedData,
          savedAt: Date.now(),
        }
      : account
  );

  localStorage.setItem(STORAGE_KEY, JSON.stringify(accounts));
  return accounts;
}
