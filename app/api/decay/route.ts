import { calculateDecay } from "@/lib/decay/calculateDecay";
import {
  getContinent,
  getRegionalRoutingForPlatform,
  isValidRegion,
} from "@/lib/decay/regions";
import {
  DECAY_QUEUE_CONFIG,
  parseDecayQueueMode,
  type DecayQueueMode,
} from "@/lib/decay/queues";
import type {
  DecayApiResponse,
  MatchSummary,
  RankData,
  RiotRegion,
} from "@/lib/decay/types";
import {
  fetchRiotApi,
  getRiotApiKey,
  isRiotApiError,
  type RiotApiProduct,
} from "@/app/services/fetchRiotApi";
import { NextRequest, NextResponse } from "next/server";
import { limitPublicRequest } from "@/lib/public-rate-limit";

export { calculateDecay as isInDecay };

type AccountResponse = {
  puuid: string;
  gameName: string;
  tagLine: string;
};

type RegionByGameResponse = {
  region: string;
};

type TftLeagueEntry = {
  queueType?: string;
  tier?: string;
  rank?: string;
  leaguePoints?: number;
  wins?: number;
  losses?: number;
};

type TftMatchInfo = {
  game_datetime?: number;
  queue_id?: number;
};

const MATCH_FETCH_COUNT = 20;

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const gameName = searchParams.get("gameName");
  const tagLine = searchParams.get("tagLine");
  const regionParam = searchParams.get("region");
  const puuidParam = searchParams.get("puuid");
  const regionServerParam = searchParams.get("regionServer");
  const queueParam = searchParams.get("queue");

  const queueMode: DecayQueueMode =
    parseDecayQueueMode(queueParam) ?? "solo";
  const queueConfig = DECAY_QUEUE_CONFIG[queueMode];
  const riotProduct: RiotApiProduct =
    queueConfig.riotAccountGame === "tft" ? "tft" : "lol";

  if (!regionParam || !isValidRegion(regionParam)) {
    return NextResponse.json(
      {
        error:
          "Invalid or missing region. Use NA, EUW, EUNE, KR, BR, OCE, JP, LAN, LAS, RU, or TR.",
      },
      { status: 400 }
    );
  }

  const region = regionParam as RiotRegion;
  const continent = getContinent(region);

  if (!continent) {
    return NextResponse.json({ error: "Unsupported region" }, { status: 400 });
  }

  let puuid = puuidParam?.trim() ?? "";
  let resolvedGameName = gameName?.trim() ?? "";
  let resolvedTagLine = tagLine?.trim() ?? "";
  let regionServer = regionServerParam?.trim().toLowerCase() ?? "";

  if (regionServer && !getRegionalRoutingForPlatform(regionServer)) {
    return NextResponse.json({ error: "Unsupported Riot platform" }, { status: 400 });
  }
  if (
    (puuid && !/^[a-z0-9_-]{1,128}$/i.test(puuid)) ||
    resolvedGameName.length > 64 || resolvedTagLine.length > 32
  ) {
    return NextResponse.json({ error: "Invalid Riot ID or account identifier" }, { status: 400 });
  }

  const needsAccountLookup = !puuid || !regionServer;

  if (needsAccountLookup && (!resolvedGameName || !resolvedTagLine)) {
    return NextResponse.json(
      { error: "Provide puuid + regionServer, or gameName + tagLine + region." },
      { status: 400 },
    );
  }

  try {
    getRiotApiKey(riotProduct);
  } catch {
    return NextResponse.json({ error: "Riot API is not configured" }, { status: 503 });
  }

  const limited = await limitPublicRequest(request, "decay");
  if (limited) return limited;

  if (needsAccountLookup) {
    const account = await getAccount(
      resolvedGameName,
      resolvedTagLine,
      continent,
      riotProduct
    );
    if ("error" in account) {
      return NextResponse.json({ error: account.error }, { status: account.status });
    }

    puuid = account.puuid;
    resolvedGameName = account.gameName;
    resolvedTagLine = account.tagLine;

    if (!regionServer) {
      const resolvedServer = await getRegionServer(
        continent,
        puuid,
        queueConfig.riotAccountGame,
        riotProduct
      );
      if ("error" in resolvedServer) {
        return NextResponse.json(
          { error: resolvedServer.error },
          { status: resolvedServer.status }
        );
      }
      regionServer = resolvedServer.regionServer;
      if (!getRegionalRoutingForPlatform(regionServer)) {
        return NextResponse.json({ error: "Riot returned an unsupported platform" }, { status: 502 });
      }
    }
  }

  const matchRouting =
    getRegionalRoutingForPlatform(regionServer) ?? continent;

  const [rankResult, matchHistory] = await Promise.all([
    getRankDataFromPuuid(puuid, regionServer, queueConfig, riotProduct),
    getMatchHistoryFromPuuid(puuid, matchRouting, queueConfig, riotProduct),
  ]);

  if ("error" in rankResult) {
    const httpStatus =
      rankResult.status === 403 || rankResult.status === 401 ? 503 : rankResult.status;
    return NextResponse.json(
      { error: rankResult.error },
      { status: httpStatus }
    );
  }

  if (queueConfig.riotAccountGame === "tft" && rankResult.length === 0) {
    return NextResponse.json({
      error: "This Riot account has no TFT ranked games on this server yet.",
    }, { status: 404 });
  }

  const decay = calculateDecay(rankResult, matchHistory, {
    queueType: queueConfig.rankQueueType,
    ruleset: queueConfig.ruleset,
  });
  const fetchedAt = Date.now();

  const payload: DecayApiResponse = {
    puuid,
    gameName: resolvedGameName,
    tagLine: resolvedTagLine,
    region,
    regionServer,
    queueMode,
    rankData: rankResult,
    matchHistory,
    decay,
    fetchedAt,
  };

  return NextResponse.json(payload);
}

async function getAccount(
  gameName: string,
  tagLine: string,
  continent: string,
  product: RiotApiProduct
): Promise<
  | { puuid: string; gameName: string; tagLine: string }
  | { error: string; status: number }
> {
  const url = `https://${continent}.api.riotgames.com/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`;
  const response = await fetchRiotApi<AccountResponse>(url, { product });

  if (isRiotApiError(response)) {
    if (response.status === 404) {
      return { error: "Account not found", status: 404 };
    }
    return { error: "Error retrieving account", status: response.status };
  }

  return {
    puuid: response.puuid,
    gameName: response.gameName,
    tagLine: response.tagLine,
  };
}

async function getRegionServer(
  continent: string,
  puuid: string,
  game: "lol" | "tft",
  product: RiotApiProduct
): Promise<{ regionServer: string } | { error: string; status: number }> {
  const url = `https://${continent}.api.riotgames.com/riot/account/v1/region/by-game/${game}/by-puuid/${encodeURIComponent(puuid)}`;
  const response = await fetchRiotApi<RegionByGameResponse>(url, { product });

  if (isRiotApiError(response)) {
    return { error: "Error retrieving region server", status: response.status };
  }

  return { regionServer: typeof response.region === "string" ? response.region.trim().toLowerCase() : "" };
}

async function getRankDataFromPuuid(
  puuid: string,
  regionServer: string,
  queueConfig: (typeof DECAY_QUEUE_CONFIG)[DecayQueueMode],
  product: RiotApiProduct
): Promise<RankData[] | { error: string; status: number }> {
  if (queueConfig.riotAccountGame === "tft") {
    const url = `https://${regionServer}.api.riotgames.com/tft/league/v1/by-puuid/${encodeURIComponent(puuid)}`;
    const response = await fetchRiotApi<TftLeagueEntry[]>(url, { product: "tft" });

    if (isRiotApiError(response)) {
      if (response.status === 404) {
        return [];
      }
      return { error: "Error retrieving TFT rank data", status: response.status };
    }

    const rows = Array.isArray(response) ? response : [];
    const rankedTft = rows.filter(
      (row) => row.queueType === queueConfig.rankQueueType || !row.queueType
    );

    const entries: RankData[] = rankedTft.map((row) => ({
      queueType: row.queueType ?? queueConfig.rankQueueType,
      tier: row.tier ?? "UNRANKED",
      rank: row.rank ?? "",
      leaguePoints: row.leaguePoints ?? 0,
      wins: row.wins ?? 0,
      losses: row.losses ?? 0,
    }));

    return entries;
  }

  const url = `https://${regionServer}.api.riotgames.com/lol/league/v4/entries/by-puuid/${encodeURIComponent(puuid)}`;
  const response = await fetchRiotApi<RankData[]>(url, { product });

  if (isRiotApiError(response)) {
    return { error: "Error retrieving rank data", status: response.status };
  }

  return response;
}

function normalizeMatchTimestampMs(raw: number): number {
  if (raw <= 0) return 0;
  if (raw < 1_000_000_000_000) return raw * 1000;
  return raw;
}

async function getMatchHistoryFromPuuid(
  puuid: string,
  regionalRouting: string,
  queueConfig: (typeof DECAY_QUEUE_CONFIG)[DecayQueueMode],
  product: RiotApiProduct
): Promise<MatchSummary[]> {
  if (queueConfig.riotAccountGame === "tft") {
    return getTftMatchHistory(
      puuid,
      regionalRouting,
      queueConfig.matchQueueId
    );
  }

  return getLolMatchHistory(
    puuid,
    regionalRouting,
    queueConfig.matchQueueId,
    product
  );
}

async function getLolMatchHistory(
  puuid: string,
  regionalRouting: string,
  rankedQueueId: number,
  product: RiotApiProduct
): Promise<MatchSummary[]> {
  const url = `https://${regionalRouting}.api.riotgames.com/lol/match/v5/matches/by-puuid/${encodeURIComponent(puuid)}/ids?queue=${rankedQueueId}&start=0&count=${MATCH_FETCH_COUNT}`;
  const response = await fetchRiotApi<string[]>(url, { product });

  if (isRiotApiError(response) || response.length === 0) {
    return [];
  }

  const matchDetails = await Promise.all(
    response.map(async (matchId) => {
      const matchUrl = `https://${regionalRouting}.api.riotgames.com/lol/match/v5/matches/${matchId}`;
      const matchResponse = await fetchRiotApi<{
        info?: { gameStartTimestamp?: number };
      }>(matchUrl, { product });

      if (isRiotApiError(matchResponse)) {
        return null;
      }

      const timestamp = normalizeMatchTimestampMs(
        matchResponse.info?.gameStartTimestamp ?? 0
      );
      if (timestamp <= 0) {
        return null;
      }

      return { matchId, timestamp };
    })
  );

  return matchDetails.filter(
    (match): match is MatchSummary => match !== null
  );
}

async function getTftMatchHistory(
  puuid: string,
  regionalRouting: string,
  rankedQueueId: number
): Promise<MatchSummary[]> {
  const base = `https://${regionalRouting}.api.riotgames.com/tft/match/v1`;
  const url = `${base}/matches/by-puuid/${encodeURIComponent(puuid)}/ids?start=0&count=${MATCH_FETCH_COUNT}`;
  const response = await fetchRiotApi<string[]>(url, { product: "tft" });

  if (isRiotApiError(response) || response.length === 0) {
    return [];
  }

  const matchDetails = await Promise.all(
    response.map(async (matchId) => {
      const matchUrl = `${base}/matches/${matchId}`;
      const matchResponse = await fetchRiotApi<{ info?: TftMatchInfo }>(
        matchUrl,
        { product: "tft" }
      );

      if (isRiotApiError(matchResponse)) {
        return null;
      }

      const queueId = matchResponse.info?.queue_id;
      if (queueId !== undefined && queueId !== rankedQueueId) {
        return null;
      }

      const timestamp = normalizeMatchTimestampMs(
        matchResponse.info?.game_datetime ?? 0
      );
      if (timestamp <= 0) {
        return null;
      }

      return { matchId, timestamp };
    })
  );

  return matchDetails.filter(
    (match): match is MatchSummary => match !== null
  );
}
