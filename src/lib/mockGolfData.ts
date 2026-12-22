import { NextTournamentDetail, Tour } from "@/types/tournamentList";

export const mockActivePgaTours: Tour[] = [
  {
    tour_id: "2",
    tour_name: "PGA Tour",
    season_id: "2026",
    active: 1,
  },
];

export const mockNextTournamentDetail: NextTournamentDetail = {
  id: 9001,
  type: "Stroke Play",
  status: "Scheduled",
  name: "The Players Championship (Mock)",
  tour_id: 2,
  country: "United States",
  course: "TPC Sawgrass (Stadium Course)",
  start_date: "2027-03-11T00:00:00Z",
  end_date: "2027-03-14T23:59:59Z",
  season: 2027,
  timezone: "America/New_York",
  prize_fund: "25000000",
  fund_currency: "USD",
  updated: new Date().toISOString(),
};
