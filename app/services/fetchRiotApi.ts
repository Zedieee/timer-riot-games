import { isRiotRoutingHost } from "@/lib/decay/regions";

type RiotApiError = { error: unknown; status: number; retryAfter?: number };

export type RiotApiResult<T> = T | RiotApiError;

/** LoL product key vs TFT product key (separate dev portal applications). */
export type RiotApiProduct = "lol" | "tft";

export function getRiotApiKey(product: RiotApiProduct = "lol"): string {
  const key =
    product === "tft"
      ? process.env.NEXT_API_RIOT_API_KEY_TFT
      : process.env.NEXT_API_RIOT_API_KEY;

  if (!key) {
    throw new Error(
      product === "tft"
        ? "TFT Riot API key is not set (NEXT_API_RIOT_API_KEY_TFT)"
        : "Riot API key is not set (NEXT_API_RIOT_API_KEY)"
    );
  }

  return key;
}

export function isRiotApiError<T>(
  value: RiotApiResult<T>
): value is RiotApiError {
  return (
    typeof value === "object" &&
    value !== null &&
    "error" in value &&
    "status" in value
  );
}

type RiotRequestOptions = RequestInit & { product?: RiotApiProduct; cacheSeconds?: number };

const MAX_IN_FLIGHT_PER_PRODUCT = 6;
const MAX_CACHED_RESPONSES = 128;
const DEFAULT_TIMEOUT_MS = 8_000;
const requests = new Map<string, Promise<RiotApiResult<unknown>>>();
const cache = new Map<string, { value: unknown; expiresAt: number }>();
const retryAt = new Map<string, number>();
const productQueues = {
  lol: { active: 0, pending: [] as Array<() => void> },
  tft: { active: 0, pending: [] as Array<() => void> },
};

async function withRiotSlot<T>(product: RiotApiProduct, run: () => Promise<T>): Promise<T> {
  const queue = productQueues[product];
  if (queue.active < MAX_IN_FLIGHT_PER_PRODUCT) {
    queue.active++;
  } else {
    await new Promise<void>((ready) => queue.pending.push(ready));
  }
  try {
    return await run();
  } finally {
    const next = queue.pending.shift();
    if (next) next();
    else queue.active--;
  }
}

function riotRetrySeconds(header: string | null): number {
  if (header === null) return 1;
  const duration = Number(header);
  if (Number.isFinite(duration) && duration >= 0) return Math.ceil(duration);
  const date = Date.parse(header);
  return Number.isFinite(date) ? Math.max(0, Math.ceil((date - Date.now()) / 1000)) : 1;
}

export async function fetchRiotApi<T>(
  url: string,
  options?: RiotRequestOptions
): Promise<RiotApiResult<T>> {
  let target: URL;
  try {
    target = new URL(url);
  } catch {
    return { error: "Unsupported Riot API destination", status: 400 };
  }
  const suffix = ".api.riotgames.com";
  if (
    target.protocol !== "https:" || target.username || target.password || target.port ||
    !target.hostname.endsWith(suffix) || !isRiotRoutingHost(target.hostname.slice(0, -suffix.length))
  ) {
    return { error: "Unsupported Riot API destination", status: 400 };
  }

  const { product = "lol", cacheSeconds = 0, ...fetchOptions } = options ?? {};
  const apiKey = getRiotApiKey(product);
  const scope = `${product}:${target.hostname}`;
  const key = `${product}:${target.href}`;
  const shareable = Object.keys(fetchOptions).length === 0;
  const originalRequest = shareable ? requests.get(key) : undefined;
  if (originalRequest) return (await originalRequest) as RiotApiResult<T>;

  if (shareable && cacheSeconds > 0) {
    const cached = cache.get(key);
    if (cached && cached.expiresAt > Date.now()) return cached.value as T;
    cache.delete(key);
  }

  const request = withRiotSlot(product, async (): Promise<RiotApiResult<T>> => {
    const blockedUntil = retryAt.get(scope) ?? 0;
    if (blockedUntil > Date.now()) {
      return { error: "Riot API rate limited", status: 429, retryAfter: Math.ceil((blockedUntil - Date.now()) / 1000) };
    }

    const headers = new Headers(fetchOptions.headers);
    headers.set("X-Riot-Token", apiKey);
    const response = await fetch(target.href, {
      ...fetchOptions,
      signal: fetchOptions.signal ?? AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
      redirect: "manual",
      headers,
      next: { revalidate: 0 },
    });

    if (response.status >= 300 && response.status < 400) {
      return { error: "Unexpected Riot API redirect", status: 502 };
    }
    if (response.status === 429) {
      const retryAfter = riotRetrySeconds(response.headers.get("Retry-After"));
      retryAt.set(scope, Math.max(retryAt.get(scope) ?? 0, Date.now() + retryAfter * 1000));
      return { error: "Riot API rate limited", status: 429, retryAfter };
    }
    if (!response.ok) {
      return { error: await response.json().catch(() => null), status: response.status };
    }

    const text = response.status === 204 ? "" : await response.text();
    const value = (text.trim() ? JSON.parse(text) : []) as T;
    if (shareable && cacheSeconds > 0 && text.trim()) {
      if (cache.size >= MAX_CACHED_RESPONSES) {
        const oldest = cache.keys().next().value;
        if (oldest !== undefined) cache.delete(oldest);
      }
      cache.set(key, { value, expiresAt: Date.now() + cacheSeconds * 1000 });
    }
    return value;
  });

  if (shareable) requests.set(key, request);
  try {
    return await request;
  } finally {
    if (shareable) requests.delete(key);
  }
}
