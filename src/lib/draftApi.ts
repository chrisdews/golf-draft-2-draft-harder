import {
  DraftFixture,
  DraftSnapshot,
  DraftSummary,
  DraftTour,
  MockUser,
} from "@/types/draft";

export const BACKEND_URL = (
  process.env.NEXT_PUBLIC_BACKEND_URL || "http://127.0.0.1:8000"
).replace(/\/$/, "");

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BACKEND_URL}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers || {}),
      },
      cache: "no-store",
    });
  } catch {
    throw new ApiError(
      `Cannot reach the Python draft backend at ${BACKEND_URL}. Start it with: npm run backend`,
      0
    );
  }

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const body = (await res.json()) as { detail?: string; error?: string };
      detail = body.detail || body.error || detail;
    } catch {
      // keep generic detail
    }
    throw new ApiError(detail, res.status);
  }

  return res.json() as Promise<T>;
}

export const draftApi = {
  health: () => request<{ status: string }>("/health"),
  listUsers: () => request<{ users: MockUser[] }>("/api/users"),
  createUser: (payload: { displayName: string; email: string }) =>
    request<{ user: MockUser }>("/api/users", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getUserDrafts: (userId: string) =>
    request<{ drafts: DraftSummary[] }>(`/api/users/${encodeURIComponent(userId)}/drafts`),
  listTours: () => request<{ tours: DraftTour[]; isMock: boolean }>("/api/tours"),
  listFixtures: (tourId: string, seasonId: number) =>
    request<{ fixtures: DraftFixture[]; isMock: boolean }>(
      `/api/tours/${encodeURIComponent(tourId)}/seasons/${seasonId}/fixtures`
    ),
  listDrafts: () => request<{ drafts: DraftSummary[] }>("/api/drafts"),
  createDraft: (payload: {
    draftName: string;
    tourId: string;
    seasonId: number;
    tournamentId: string;
    userId: string;
    rounds: number;
  }) =>
    request<DraftSnapshot>("/api/drafts", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getDraft: (draftId: string) =>
    request<DraftSnapshot>(`/api/drafts/${encodeURIComponent(draftId)}`),
  joinDraft: (draftId: string, userId: string) =>
    request<DraftSnapshot>(`/api/drafts/${encodeURIComponent(draftId)}/join`, {
      method: "POST",
      body: JSON.stringify({ userId }),
    }),
  randomizeOrder: (draftId: string, userId: string) =>
    request<DraftSnapshot>(`/api/drafts/${encodeURIComponent(draftId)}/randomize`, {
      method: "POST",
      body: JSON.stringify({ userId }),
    }),
  startDraft: (draftId: string, userId: string) =>
    request<DraftSnapshot>(`/api/drafts/${encodeURIComponent(draftId)}/start`, {
      method: "POST",
      body: JSON.stringify({ userId }),
    }),
  makePick: (draftId: string, userId: string, playerId: number) =>
    request<DraftSnapshot>(`/api/drafts/${encodeURIComponent(draftId)}/picks`, {
      method: "POST",
      body: JSON.stringify({ userId, playerId }),
    }),
  resetDraft: (draftId: string, userId: string) =>
    request<DraftSnapshot>(`/api/drafts/${encodeURIComponent(draftId)}/reset`, {
      method: "POST",
      body: JSON.stringify({ userId }),
    }),
  eventsUrl: (draftId: string) =>
    `${BACKEND_URL}/api/drafts/${encodeURIComponent(draftId)}/events`,
};
