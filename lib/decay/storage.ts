import type { DecayApiResponse, RiotRegion, SavedDecayAccount } from "./types";

const STORAGE_KEY = "lol-decay-tracker-accounts";

export function loadSavedAccounts(): SavedDecayAccount[] {
  if (typeof window === "undefined") return [];

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedDecayAccount[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAccountFromResponse(
  response: DecayApiResponse,
  region: RiotRegion
): SavedDecayAccount[] {
  const accounts = loadSavedAccounts();
  const next: SavedDecayAccount = {
    puuid: response.puuid,
    gameName: response.gameName,
    tagLine: response.tagLine,
    region,
    regionServer: response.regionServer,
    cachedData: response,
    savedAt: Date.now(),
  };

  const filtered = accounts.filter((a) => a.puuid !== response.puuid);
  const updated = [next, ...filtered].slice(0, 10);

  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

export function removeSavedAccount(puuid: string): SavedDecayAccount[] {
  const updated = loadSavedAccounts().filter((a) => a.puuid !== puuid);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

export function updateCachedData(
  puuid: string,
  cachedData: DecayApiResponse
): SavedDecayAccount[] {
  const accounts = loadSavedAccounts().map((account) =>
    account.puuid === puuid
      ? {
          ...account,
          gameName: cachedData.gameName,
          tagLine: cachedData.tagLine,
          regionServer: cachedData.regionServer,
          cachedData,
          savedAt: Date.now(),
        }
      : account
  );

  localStorage.setItem(STORAGE_KEY, JSON.stringify(accounts));
  return accounts;
}
