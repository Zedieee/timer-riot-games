import { isRiotRoutingHost } from "@/lib/decay/regions";

type RiotApiError = { error: unknown; status: number };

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

export async function fetchRiotApi<T>(
  url: string,
  options?: RequestInit & { product?: RiotApiProduct }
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

  const { product = "lol", ...fetchOptions } = options ?? {};
  const apiKey = getRiotApiKey(product);

  const response = await fetch(target.href, {
    ...fetchOptions,
    redirect: "manual",
    headers: {
      ...fetchOptions.headers,
      "X-Riot-Token": apiKey,
    },
    next: { revalidate: 0 },
  });

  if (response.status >= 300 && response.status < 400) {
    return { error: "Unexpected Riot API redirect", status: 502 };
  }

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    return { error: errorData, status: response.status };
  }

  if (response.status === 204) {
    return [] as T;
  }

  const text = await response.text();
  if (!text.trim()) {
    return [] as T;
  }

  return JSON.parse(text) as T;
}
