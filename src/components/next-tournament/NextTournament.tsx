import { store } from "../../store";
import { setNextTournament } from "../../store/tournamentListSlice";
import { NextTournamentDetail, Tour } from "../../types/tournamentList";

interface ActivePgaTourResponse {
  activePgaTour: Tour[];
  isMock?: boolean;
}

interface NextTournamentResponse {
  nextTournamentDetail?: NextTournamentDetail;
  isMock?: boolean;
}

function getBaseUrl(): string {
  return process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
}

async function fetchActivePgaTour(): Promise<ActivePgaTourResponse> {
  const res = await fetch(`${getBaseUrl()}/rapidapi/active-pga-tour`, {
    cache: "no-store",
  });
  if (!res.ok) {
    // This will activate the closest `error.js` Error Boundary
    throw new Error("Failed to fetch tournaments list");
  }
  return res.json();
}

async function fetchNextTournament(
  activePgaTour: Tour
): Promise<NextTournamentResponse> {
  const params = new URLSearchParams({
    tourId: activePgaTour.tour_id,
    seasonId: activePgaTour.season_id,
  });
  const res = await fetch(
    `${getBaseUrl()}/rapidapi/next-tournament?${params.toString()}`,
    { cache: "no-store" }
  );
  if (!res.ok) {
    // This will activate the closest `error.js` Error Boundary // need to implement these
    throw new Error("Failed to fetch next tournament");
  }
  return res.json();
}

// server side
export default async function NextTournament() {
  const { activePgaTour } = await fetchActivePgaTour();
  const primaryTour = activePgaTour?.[0];

  if (!primaryTour) {
    return (
      <div className="flex flex-col w-full">
        <p className="text-sm text-gray-500">No active PGA tour found.</p>
      </div>
    );
  }

  const { nextTournamentDetail, isMock } =
    await fetchNextTournament(primaryTour);

  if (nextTournamentDetail) {
    store.dispatch(setNextTournament(nextTournamentDetail));
  }
  const nextTournamentDetailFromState =
    store.getState().tournamentList.nextTournamentDetail;

  const { name, country, course } = nextTournamentDetailFromState || {
    name: "",
    country: "",
    course: "",
  };

  return (
    <div className="flex flex-col w-full">
      <h3 className="font-bold">{name}</h3>
      <h4>{course}</h4>
      <h5>{country}</h5>
      {isMock && (
        <span className="mt-1 inline-block w-fit rounded bg-yellow-100 px-2 py-0.5 text-xs text-yellow-800">
          Mock data (no API key configured)
        </span>
      )}
    </div>
  );
}
