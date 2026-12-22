export interface MockUser {
  id: string;
  displayName: string;
  email: string;
  avatarInitials: string;
}

export interface DraftParticipant extends MockUser {
  role: "admin" | "user";
  draftOrderWeight: number;
}

export interface DraftTour {
  tour_id: string;
  season_id: number;
  tour_name: string;
  active: boolean;
}

export interface DraftFixture {
  id: string;
  tour_id: string;
  name: string;
  course: string;
  country: string;
  start_date: string;
  end_date: string;
  type: string;
  timezone: string;
  prize_fund: string;
  fund_currency: string;
}

export interface DraftSummary {
  id: string;
  draftName: string;
  tournamentName: string;
  status: "lobby" | "in_progress" | "finished";
  role?: "admin" | "user";
  currentPick: number;
  totalPicks: number;
  memberCount: number;
  rounds: number;
}

export interface DraftInfo {
  id: string;
  draftName: string;
  tourId: string;
  seasonId: number;
  tournamentId: string;
  status: "lobby" | "in_progress" | "finished";
  draftStarted: boolean;
  draftFinished: boolean;
  currentPick: number;
  totalPicks: number;
  rounds: number;
  createdBy: string;
  createdAt: string;
}

export interface DraftPick {
  pick: number;
  round: number;
  userId: string;
  username: string;
  player_id: number | null;
  player_first_name: string | null;
  player_last_name: string | null;
  player_country: string | null;
  pickedAt: string | null;
}

export interface CurrentTurn {
  pick: number;
  round: number;
  userId: string;
  username: string;
}

export interface AvailablePlayer {
  player_id: number;
  first_name: string;
  last_name: string;
  country: string;
  world_ranking: number;
  selectedBy: { userId: string; username: string } | null;
}

export interface LeaderboardEntry {
  position: number;
  player_id: number;
  first_name: string;
  last_name: string;
  country: string;
  holes_played: number;
  current_round: number;
  status: string;
  strokes: number;
  total_to_par: number;
  world_ranking: number;
  owner: string | null;
  ownerId: string | null;
}

export interface StandingEntry {
  rank: number;
  userId: string;
  displayName: string;
  totalToPar: number;
  draftedCount: number;
  players: { player_id: number; name: string; totalToPar: number }[];
}

export interface DraftSnapshot {
  draft: DraftInfo;
  tournament: DraftFixture | null;
  users: DraftParticipant[];
  picks: DraftPick[];
  currentTurn: CurrentTurn | null;
  availablePlayers: AvailablePlayer[];
  leaderboard: LeaderboardEntry[];
  standings: StandingEntry[];
}
