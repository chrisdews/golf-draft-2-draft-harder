import { NextResponse, NextRequest } from "next/server";
import { mockNextTournamentDetail } from "@/lib/mockGolfData";
import { NextTournamentDetail } from "@/types/tournamentList";

export async function GET(req: NextRequest) {
  const apiKey = process.env.NEXT_PUBLIC_API_KEY;

  if (!apiKey) {
    return NextResponse.json({
      nextTournamentDetail: mockNextTournamentDetail,
      isMock: true,
    });
  }

  try {
    const tourId = req.nextUrl.searchParams.get("tourId");
    const seasonId = req.nextUrl.searchParams.get("seasonId");

    if (!tourId || !seasonId) {
      return NextResponse.json(
        { error: "Missing required tourId or seasonId query parameter" },
        { status: 400 }
      );
    }

    const fixturesRes = await fetch(
      `https://golf-leaderboard-data.p.rapidapi.com/fixtures/${encodeURIComponent(tourId)}/${encodeURIComponent(seasonId)}`,
      {
        method: "GET",
        headers: {
          "x-rapidapi-key": apiKey,
          "x-rapidapi-host": "golf-leaderboard-data.p.rapidapi.com",
        },
      }
    );

    if (!fixturesRes.ok) {
      return NextResponse.json(
        { error: `Upstream RapidAPI error (${fixturesRes.status})` },
        { status: 502 }
      );
    }

    const fixturesData = await fixturesRes.json();
    const results: NextTournamentDetail[] = Array.isArray(fixturesData?.results)
      ? fixturesData.results
      : [];

    const nextTournamentDetail = results
      .filter((tournament) => tournament?.type === "Stroke Play")
      .filter((tournament) => Date.parse(tournament?.end_date) > Date.now())
      .sort(
        (a, b) => Date.parse(a?.start_date) - Date.parse(b?.start_date)
      )[0];

    return NextResponse.json({ nextTournamentDetail, isMock: false });
  } catch {
    return NextResponse.json(
      { error: "Internal Server Error - next tournament" },
      { status: 500 }
    );
  }
}
