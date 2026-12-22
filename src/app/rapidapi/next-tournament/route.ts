import { NextResponse, NextRequest } from "next/server";
import { getNextTournament, GolfApiError } from "@/lib/golfData";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const tourId = req.nextUrl.searchParams.get("tourId");
    const seasonId = req.nextUrl.searchParams.get("seasonId");

    if (!tourId || !seasonId) {
      return NextResponse.json(
        { error: "Missing required tourId or seasonId query parameter" },
        { status: 400 }
      );
    }

    const result = await getNextTournament(tourId, seasonId);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof GolfApiError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Internal Server Error - next tournament" },
      { status: 500 }
    );
  }
}
