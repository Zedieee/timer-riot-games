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
  const { product = "lol", ...fetchOptions } = options ?? {};
  const apiKey = getRiotApiKey(product);

  const response = await fetch(url, {
    ...fetchOptions,
    headers: {
      ...fetchOptions.headers,
      "X-Riot-Token": apiKey,
    },
    next: { revalidate: 0 },
  });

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
