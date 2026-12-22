import {
  mockActivePgaTours,
  mockNextTournamentDetail,
} from "@/lib/mockGolfData";
import { NextTournamentDetail, Tour } from "@/types/tournamentList";

export interface ActivePgaTourResult {
  activePgaTour: Tour[];
  isMock: boolean;
}

export interface NextTournamentResult {
  nextTournamentDetail?: NextTournamentDetail;
  isMock: boolean;
}

export class GolfApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "GolfApiError";
    this.status = status;
  }
}

export async function getActivePgaTours(): Promise<ActivePgaTourResult> {
  const apiKey = process.env.NEXT_PUBLIC_API_KEY;

  if (!apiKey) {
    return { activePgaTour: mockActivePgaTours, isMock: true };
  }

  const res = await fetch("https://golf-leaderboard-data.p.rapidapi.com/tours", {
    method: "GET",
    headers: {
      "x-rapidapi-key": apiKey,
      "x-rapidapi-host": "golf-leaderboard-data.p.rapidapi.com",
    },
    cache: "no-store",
  });

  if (!res.ok) {
    throw new GolfApiError(`Upstream RapidAPI error (${res.status})`, 502);
  }

  const data = await res.json();
  const results: Tour[] = Array.isArray(data?.results) ? data.results : [];
  const activePgaTour = results.filter(
    (tour) => tour.tour_name?.includes("PGA") && tour.active
  );

  if (activePgaTour.length === 0) {
    throw new GolfApiError(
      "Internal Server Error - No Active PGA Tournament",
      500
    );
  }

  return { activePgaTour, isMock: false };
}

export async function getNextTournament(
  tourId: string,
  seasonId: string
): Promise<NextTournamentResult> {
  const apiKey = process.env.NEXT_PUBLIC_API_KEY;

  if (!apiKey) {
    return { nextTournamentDetail: mockNextTournamentDetail, isMock: true };
  }

  const fixturesRes = await fetch(
    `https://golf-leaderboard-data.p.rapidapi.com/fixtures/${encodeURIComponent(tourId)}/${encodeURIComponent(seasonId)}`,
    {
      method: "GET",
      headers: {
        "x-rapidapi-key": apiKey,
        "x-rapidapi-host": "golf-leaderboard-data.p.rapidapi.com",
      },
      cache: "no-store",
    }
  );

  if (!fixturesRes.ok) {
    throw new GolfApiError(
      `Upstream RapidAPI error (${fixturesRes.status})`,
      502
    );
  }

  const fixturesData = await fixturesRes.json();
  const results: NextTournamentDetail[] = Array.isArray(fixturesData?.results)
    ? fixturesData.results
    : [];

  const nextTournamentDetail = results
    .filter((tournament) => tournament?.type === "Stroke Play")
    .filter((tournament) => Date.parse(tournament?.end_date) > Date.now())
    .sort((a, b) => Date.parse(a?.start_date) - Date.parse(b?.start_date))[0];

  return { nextTournamentDetail, isMock: false };
}
