import { calculateDecay } from "@/lib/decay/calculateDecay";
import { getContinent, isValidRegion } from "@/lib/decay/regions";
import type {
  DecayApiResponse,
  MatchSummary,
  RankData,
  RiotRegion,
} from "@/lib/decay/types";
import {
  fetchRiotApi,
  isRiotApiError,
} from "@/app/services/fetchRiotApi";
import { NextRequest, NextResponse } from "next/server";

export { calculateDecay as isInDecay };

type AccountResponse = {
  puuid: string;
  gameName: string;
  tagLine: string;
};

type RegionByGameResponse = {
  region: string;
};

const MATCH_FETCH_COUNT = 20;

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const gameName = searchParams.get("gameName");
  const tagLine = searchParams.get("tagLine");
  const regionParam = searchParams.get("region");
  const puuidParam = searchParams.get("puuid");
  const regionServerParam = searchParams.get("regionServer");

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
  let regionServer = regionServerParam?.trim() ?? "";

  const needsAccountLookup = !puuid || !regionServer;

  if (needsAccountLookup) {
    if (!resolvedGameName || !resolvedTagLine) {
      return NextResponse.json(
        {
          error:
            "Provide puuid + regionServer, or gameName + tagLine + region.",
        },
        { status: 400 }
      );
    }

    const account = await getAccount(resolvedGameName, resolvedTagLine, continent);
    if ("error" in account) {
      return NextResponse.json({ error: account.error }, { status: account.status });
    }

    puuid = account.puuid;
    resolvedGameName = account.gameName;
    resolvedTagLine = account.tagLine;

    if (!regionServer) {
      const resolvedServer = await getRegionServer(continent, puuid);
      if ("error" in resolvedServer) {
        return NextResponse.json(
          { error: resolvedServer.error },
          { status: resolvedServer.status }
        );
      }
      regionServer = resolvedServer.regionServer;
    }
  }

  const [rankResult, matchHistory] = await Promise.all([
    getRankDataFromPuuid(puuid, regionServer),
    getMatchHistoryFromPuuid(puuid, continent),
  ]);

  if ("error" in rankResult) {
    return NextResponse.json(
      { error: rankResult.error },
      { status: rankResult.status }
    );
  }

  const decay = calculateDecay(rankResult, matchHistory);
  const fetchedAt = Date.now();

  const payload: DecayApiResponse = {
    puuid,
    gameName: resolvedGameName,
    tagLine: resolvedTagLine,
    region,
    regionServer,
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
  continent: string
): Promise<
  | { puuid: string; gameName: string; tagLine: string }
  | { error: string; status: number }
> {
  const url = `https://${continent}.api.riotgames.com/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`;
  const response = await fetchRiotApi<AccountResponse>(url);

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
  puuid: string
): Promise<{ regionServer: string } | { error: string; status: number }> {
  const url = `https://${continent}.api.riotgames.com/riot/account/v1/region/by-game/lol/by-puuid/${puuid}`;
  const response = await fetchRiotApi<RegionByGameResponse>(url);

  if (isRiotApiError(response)) {
    return { error: "Error retrieving region server", status: response.status };
  }

  return { regionServer: response.region };
}

async function getRankDataFromPuuid(
  puuid: string,
  regionServer: string
): Promise<RankData[] | { error: string; status: number }> {
  const url = `https://${regionServer}.api.riotgames.com/lol/league/v4/entries/by-puuid/${puuid}`;
  const response = await fetchRiotApi<RankData[]>(url);

  if (isRiotApiError(response)) {
    return { error: "Error retrieving rank data", status: response.status };
  }

  return response;
}

async function getMatchHistoryFromPuuid(
  puuid: string,
  continent: string
): Promise<MatchSummary[]> {
  const url = `https://${continent}.api.riotgames.com/lol/match/v5/matches/by-puuid/${puuid}/ids?queue=420&start=0&count=${MATCH_FETCH_COUNT}`;
  const response = await fetchRiotApi<string[]>(url);

  if (isRiotApiError(response) || response.length === 0) {
    return [];
  }

  const matchDetails = await Promise.all(
    response.map(async (matchId) => {
      const matchUrl = `https://${continent}.api.riotgames.com/lol/match/v5/matches/${matchId}`;
      const matchResponse = await fetchRiotApi<{
        info?: { gameStartTimestamp?: number };
      }>(matchUrl);

      if (isRiotApiError(matchResponse)) {
        return null;
      }

      return {
        matchId,
        timestamp: matchResponse.info?.gameStartTimestamp ?? 0,
      };
    })
  );

  return matchDetails.filter(
    (match): match is MatchSummary => match !== null && match.timestamp > 0
  );
}
