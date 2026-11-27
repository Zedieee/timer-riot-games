import type { DecayQueueMode } from "./queues";
import type { DecayApiResponse, RiotRegion, SavedDecayAccount } from "./types";

const STORAGE_KEY = "lol-decay-tracker-accounts";

function accountStorageKey(puuid: string, queueMode: DecayQueueMode): string {
  return `${puuid}:${queueMode}`;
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
  const updated = [next, ...filtered].slice(0, 10);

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
