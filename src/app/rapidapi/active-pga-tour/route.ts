import { NextResponse } from "next/server";
import { getActivePgaTours, GolfApiError } from "@/lib/golfData";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const result = await getActivePgaTours();
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof GolfApiError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Internal Server Error - active PGA tour" },
      { status: 500 }
    );
  }
}
