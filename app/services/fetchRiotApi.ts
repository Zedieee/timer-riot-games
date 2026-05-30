type RiotApiError = { error: unknown; status: number };

export type RiotApiResult<T> = T | RiotApiError;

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
  options?: RequestInit
): Promise<RiotApiResult<T>> {
  const apiKey = process.env.NEXT_API_RIOT_API_KEY;
  if (!apiKey) {
    throw new Error("Riot API key is not set in environment variables");
  }

  const response = await fetch(url, {
    ...options,
    headers: {
      ...options?.headers,
      "X-Riot-Token": apiKey,
    },
    next: { revalidate: 0 },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    return { error: errorData, status: response.status };
  }

  return response.json() as Promise<T>;
}
