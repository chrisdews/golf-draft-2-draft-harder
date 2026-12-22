import { getActivePgaTours, getNextTournament } from "../../lib/golfData";
import { store } from "../../store";
import { setNextTournament } from "../../store/tournamentListSlice";

// server side
export default async function NextTournament() {
  const { activePgaTour } = await getActivePgaTours();
  const primaryTour = activePgaTour?.[0];

  if (!primaryTour) {
    return (
      <div className="flex flex-col w-full">
        <p className="text-sm text-gray-500">No active PGA tour found.</p>
      </div>
    );
  }

  const { nextTournamentDetail, isMock } = await getNextTournament(
    primaryTour.tour_id,
    primaryTour.season_id
  );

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
