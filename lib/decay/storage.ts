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

/** Same Riot ID even when older rows were stored under a different puuid. */
export function playerIdentity(account: {
  gameName: string;
  tagLine: string;
  region: string;
}): string {
  return `${account.gameName.trim().toLowerCase()}#${account.tagLine.trim().toLowerCase()}|${account.region}`;
}

/** Keep every queue cache, but cap how many distinct Riot accounts are stored. */
function trimByPlayer(accounts: SavedDecayAccount[]): SavedDecayAccount[] {
  const keep = new Set<string>();
  for (const account of accounts) {
    keep.add(playerIdentity(account));
    if (keep.size >= MAX_SAVED_PLAYERS) break;
  }
  return accounts.filter((account) => keep.has(playerIdentity(account)));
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

export type GroupSavedAccountsOptions = {
  /** Only these queues appear in suggestions (e.g. TFT page hides Solo/Flex). */
  modes?: DecayQueueMode[];
  /** Emblem and puuid come from this queue when the player has it saved. */
  preferQueue?: DecayQueueMode;
};

/** One row per Riot ID. Queue caches stay separate underneath. */
export function groupSavedAccounts(
  accounts: SavedDecayAccount[],
  options?: GroupSavedAccountsOptions
): SavedPlayerGroup[] {
  const allowed = options?.modes;
  const preferQueue = options?.preferQueue;
  const visible = allowed
    ? accounts.filter((account) => allowed.includes(queueModeOf(account)))
    : accounts;
  const groups = new Map<string, SavedPlayerGroup>();

  for (const account of visible) {
    const mode = queueModeOf(account);
    const key = playerIdentity(account);
    const existing = groups.get(key);

    if (!existing) {
      groups.set(key, {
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

    const preferThis =
      preferQueue !== undefined && mode === preferQueue;
    const preferExisting =
      preferQueue !== undefined &&
      queueModeOf(existing.representative) === preferQueue;
    const newer = account.savedAt >= existing.representative.savedAt;

    if ((preferThis && !preferExisting) || (preferThis === preferExisting && newer)) {
      existing.representative = account;
      existing.puuid = account.puuid;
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

function dedupeQueueRows(accounts: SavedDecayAccount[]): SavedDecayAccount[] {
  const newest = new Map<string, SavedDecayAccount>();
  for (const account of accounts) {
    const key = `${playerIdentity(account)}|${queueModeOf(account)}`;
    const current = newest.get(key);
    if (!current || account.savedAt >= current.savedAt) {
      newest.set(key, account);
    }
  }
  return accounts.filter((account) => newest.get(`${playerIdentity(account)}|${queueModeOf(account)}`) === account);
}

export function loadSavedAccounts(): SavedDecayAccount[] {
  if (typeof window === "undefined") return [];

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedDecayAccount[];
    if (!Array.isArray(parsed)) return [];
    const normalized = parsed.map((account) => ({
      ...account,
      queueMode: account.queueMode ?? account.cachedData?.queueMode ?? "solo",
    }));
    const deduped = dedupeQueueRows(normalized);
    if (deduped.length !== normalized.length) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(deduped));
    }
    return deduped;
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

  const identity = playerIdentity(next);
  const filtered = accounts.filter(
    (account) =>
      !(
        playerIdentity(account) === identity &&
        queueModeOf(account) === queueMode
      )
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
