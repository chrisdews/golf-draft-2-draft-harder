import { NextResponse } from "next/server";
import { mockActivePgaTours } from "@/lib/mockGolfData";
import { Tour } from "@/types/tournamentList";

export async function GET() {
  const apiKey = process.env.NEXT_PUBLIC_API_KEY;

  if (!apiKey) {
    return NextResponse.json({ activePgaTour: mockActivePgaTours, isMock: true });
  }

  try {
    const res = await fetch(
      "https://golf-leaderboard-data.p.rapidapi.com/tours",
      {
        method: "GET",
        headers: {
          "x-rapidapi-key": apiKey,
          "x-rapidapi-host": "golf-leaderboard-data.p.rapidapi.com",
        },
      }
    );

    if (!res.ok) {
      return NextResponse.json(
        { error: `Upstream RapidAPI error (${res.status})` },
        { status: 502 }
      );
    }

    const data = await res.json();
    const results: Tour[] = Array.isArray(data?.results) ? data.results : [];

    const activePgaTour = results.filter(
      (tour) => tour.tour_name?.includes("PGA") && tour.active
    );

    if (activePgaTour.length === 0) {
      return NextResponse.json(
        { error: "Internal Server Error - No Active PGA Tournament" },
        { status: 500 }
      );
    }

    return NextResponse.json({ activePgaTour, isMock: false });
  } catch {
    return NextResponse.json(
      { error: "Internal Server Error - active PGA tour" },
      { status: 500 }
    );
  }
}
