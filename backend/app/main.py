from __future__ import annotations

import asyncio
import json
import random
import re
import secrets
from contextlib import asynccontextmanager
from typing import Any, AsyncIterator

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from app.db import get_conn, init_db, utc_now_iso
from app.events import broker
from app.mock_data import (
    MOCK_FIXTURES,
    MOCK_TOURS,
    get_entry_list,
    get_fixture_by_id,
    get_leaderboard,
)
from app.services import build_snake_order, calculate_rounds, compute_standings


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    init_db()
    yield


app = FastAPI(title="Golf Draft API", version="2.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_origin_regex=r"^https://.*\.workers\.dev$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class CreateUserRequest(BaseModel):
    displayName: str = Field(..., min_length=1, max_length=60)
    email: str = Field(..., min_length=3, max_length=120)


class CreateDraftRequest(BaseModel):
    draftName: str = Field(..., min_length=1, max_length=80)
    tourId: str = Field(..., min_length=1)
    seasonId: int
    tournamentId: str = Field(..., min_length=1)
    userId: str = Field(..., min_length=1)
    rounds: int = Field(default=0, ge=0, le=12)


class UserActionRequest(BaseModel):
    userId: str = Field(..., min_length=1)


class MakePickRequest(BaseModel):
    userId: str = Field(..., min_length=1)
    playerId: int


def _slugify(value: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")
    return slug[:24] or "draft"


def _initials(name: str) -> str:
    parts = [p for p in name.strip().split() if p]
    if not parts:
        return "?"
    if len(parts) == 1:
        return parts[0][:2].upper()
    return (parts[0][0] + parts[-1][0]).upper()


def _serialize_draft_snapshot(draft_id: str) -> dict[str, Any]:
    with get_conn() as conn:
        draft_row = conn.execute("SELECT * FROM drafts WHERE id = ?", (draft_id,)).fetchone()
        if not draft_row:
            raise HTTPException(status_code=404, detail="Draft not found.")

        user_rows = conn.execute(
            """
            SELECT u.id, u.display_name, u.email, u.avatar_initials,
                   du.role, du.draft_order_weight, du.joined_at
            FROM draft_users du
            JOIN users u ON u.id = du.user_id
            WHERE du.draft_id = ?
            ORDER BY du.draft_order_weight ASC, du.joined_at ASC
            """,
            (draft_id,),
        ).fetchall()

        pick_rows = conn.execute(
            """
            SELECT * FROM draft_picks
            WHERE draft_id = ?
            ORDER BY pick_number ASC
            """,
            (draft_id,),
        ).fetchall()

    users = [
        {
            "id": r["id"],
            "displayName": r["display_name"],
            "email": r["email"],
            "avatarInitials": r["avatar_initials"],
            "role": r["role"],
            "draftOrderWeight": r["draft_order_weight"],
        }
        for r in user_rows
    ]

    picks = [
        {
            "pick": r["pick_number"],
            "round": r["round_number"],
            "userId": r["user_id"],
            "username": r["username"],
            "player_id": r["player_id"],
            "player_first_name": r["player_first_name"],
            "player_last_name": r["player_last_name"],
            "player_country": r["player_country"],
            "pickedAt": r["picked_at"],
        }
        for r in pick_rows
    ]

    drafted_by_player: dict[int, dict[str, str]] = {
        int(p["player_id"]): {"userId": p["userId"], "username": p["username"]}
        for p in picks
        if p["player_id"] is not None
    }

    tournament_data = get_entry_list(draft_row["tournament_id"])
    tournament = tournament_data["tournament"] if tournament_data else None
    raw_players = tournament_data["entry_list"] if tournament_data else []
    available_players = [
        {
            **player,
            "selectedBy": drafted_by_player.get(int(player["player_id"])),
        }
        for player in raw_players
    ]

    raw_leaderboard = get_leaderboard(draft_row["tournament_id"])
    leaderboard = [
        {
            **entry,
            "owner": drafted_by_player.get(int(entry["player_id"]), {}).get("username"),
            "ownerId": drafted_by_player.get(int(entry["player_id"]), {}).get("userId"),
        }
        for entry in raw_leaderboard
    ]

    current_pick = int(draft_row["current_pick"])
    total_picks = len(picks)
    status = draft_row["status"]
    current_turn = None
    if status == "in_progress" and 1 <= current_pick <= total_picks:
        slot = picks[current_pick - 1]
        current_turn = {
            "pick": slot["pick"],
            "round": slot["round"],
            "userId": slot["userId"],
            "username": slot["username"],
        }

    return {
        "draft": {
            "id": draft_row["id"],
            "draftName": draft_row["draft_name"],
            "tourId": draft_row["tour_id"],
            "seasonId": draft_row["season_id"],
            "tournamentId": draft_row["tournament_id"],
            "status": status,
            "draftStarted": status != "lobby",
            "draftFinished": status == "finished",
            "currentPick": current_pick,
            "totalPicks": total_picks,
            "rounds": draft_row["rounds"],
            "createdBy": draft_row["created_by"],
            "createdAt": draft_row["created_at"],
        },
        "tournament": tournament,
        "users": users,
        "picks": picks,
        "currentTurn": current_turn,
        "availablePlayers": available_players,
        "leaderboard": leaderboard,
        "standings": compute_standings(users, picks, raw_leaderboard),
    }


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/users")
def list_users() -> dict[str, Any]:
    with get_conn() as conn:
        rows = conn.execute("SELECT id, display_name, email, avatar_initials FROM users ORDER BY rowid ASC").fetchall()
    return {
        "users": [
            {
                "id": r["id"],
                "displayName": r["display_name"],
                "email": r["email"],
                "avatarInitials": r["avatar_initials"],
            }
            for r in rows
        ]
    }


@app.post("/api/users", status_code=201)
def create_user(payload: CreateUserRequest) -> dict[str, Any]:
    user_id = f"user-{_slugify(payload.displayName)}-{secrets.token_hex(2)}"
    initials = _initials(payload.displayName)
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO users (id, display_name, email, avatar_initials) VALUES (?, ?, ?, ?)",
            (user_id, payload.displayName.strip(), payload.email.strip(), initials),
        )
    return {
        "user": {
            "id": user_id,
            "displayName": payload.displayName.strip(),
            "email": payload.email.strip(),
            "avatarInitials": initials,
        }
    }


@app.get("/api/users/{user_id}/drafts")
def get_user_drafts(user_id: str) -> dict[str, Any]:
    with get_conn() as conn:
        rows = conn.execute(
            """
            SELECT d.id, d.draft_name, d.tournament_id, d.status, d.current_pick, d.rounds,
                   du.role,
                   (SELECT COUNT(*) FROM draft_users WHERE draft_id = d.id) AS member_count,
                   (SELECT COUNT(*) FROM draft_picks WHERE draft_id = d.id) AS total_picks
            FROM draft_users du
            JOIN drafts d ON d.id = du.draft_id
            WHERE du.user_id = ?
            ORDER BY d.created_at DESC
            """,
            (user_id,),
        ).fetchall()

    drafts = []
    for r in rows:
        fixture = get_fixture_by_id(r["tournament_id"])
        drafts.append(
            {
                "id": r["id"],
                "draftName": r["draft_name"],
                "tournamentName": fixture["name"] if fixture else r["tournament_id"],
                "status": r["status"],
                "role": r["role"],
                "currentPick": r["current_pick"],
                "totalPicks": r["total_picks"],
                "memberCount": r["member_count"],
                "rounds": r["rounds"],
            }
        )
    return {"drafts": drafts}


@app.get("/api/tours")
def list_tours(include_inactive: bool = Query(default=False)) -> dict[str, Any]:
    tours = MOCK_TOURS if include_inactive else [t for t in MOCK_TOURS if t["active"]]
    return {"tours": tours, "isMock": True}


@app.get("/api/tours/{tour_id}/seasons/{season_id}/fixtures")
def list_fixtures(tour_id: str, season_id: int) -> dict[str, Any]:
    _ = season_id
    raw = MOCK_FIXTURES.get(tour_id, [])
    upcoming = [f for f in raw if f["type"] == "Stroke Play"]
    return {"fixtures": upcoming, "isMock": True}


@app.get("/api/tournaments/{tournament_id}")
def get_tournament(tournament_id: str) -> dict[str, Any]:
    data = get_entry_list(tournament_id)
    if not data:
        raise HTTPException(status_code=404, detail="Tournament not found.")
    return {**data, "isMock": True}


@app.get("/api/tournaments/{tournament_id}/leaderboard")
def get_tournament_leaderboard(tournament_id: str) -> dict[str, Any]:
    fixture = get_fixture_by_id(tournament_id)
    if not fixture:
        raise HTTPException(status_code=404, detail="Tournament not found.")
    return {"leaderboard": get_leaderboard(tournament_id), "isMock": True}


@app.get("/api/drafts")
def list_drafts() -> dict[str, Any]:
    with get_conn() as conn:
        rows = conn.execute(
            """
            SELECT d.id, d.draft_name, d.tournament_id, d.status, d.current_pick, d.rounds,
                   (SELECT COUNT(*) FROM draft_users WHERE draft_id = d.id) AS member_count,
                   (SELECT COUNT(*) FROM draft_picks WHERE draft_id = d.id) AS total_picks
            FROM drafts d
            ORDER BY d.created_at DESC
            """
        ).fetchall()

    return {
        "drafts": [
            {
                "id": r["id"],
                "draftName": r["draft_name"],
                "tournamentName": (get_fixture_by_id(r["tournament_id"]) or {}).get("name", r["tournament_id"]),
                "status": r["status"],
                "currentPick": r["current_pick"],
                "totalPicks": r["total_picks"],
                "memberCount": r["member_count"],
                "rounds": r["rounds"],
            }
            for r in rows
        ]
    }


@app.post("/api/drafts", status_code=201)
def create_draft(payload: CreateDraftRequest) -> dict[str, Any]:
    if not get_fixture_by_id(payload.tournamentId):
        raise HTTPException(status_code=404, detail="Tournament not found.")

    draft_id = f"{_slugify(payload.draftName)}-{secrets.token_hex(2)}"
    now = utc_now_iso()
    with get_conn() as conn:
        user = conn.execute("SELECT id FROM users WHERE id = ?", (payload.userId,)).fetchone()
        if not user:
            raise HTTPException(status_code=404, detail="User not found.")

        conn.execute(
            """
            INSERT INTO drafts (
                id, draft_name, tour_id, season_id, tournament_id,
                status, current_pick, rounds, created_by, created_at
            ) VALUES (?, ?, ?, ?, ?, 'lobby', 0, ?, ?, ?)
            """,
            (
                draft_id,
                payload.draftName.strip(),
                payload.tourId,
                payload.seasonId,
                payload.tournamentId,
                payload.rounds,
                payload.userId,
                now,
            ),
        )
        conn.execute(
            """
            INSERT INTO draft_users (draft_id, user_id, role, draft_order_weight, joined_at)
            VALUES (?, ?, 'admin', ?, ?)
            """,
            (draft_id, payload.userId, random.random(), now),
        )

    return _serialize_draft_snapshot(draft_id)


@app.get("/api/drafts/{draft_id}")
def get_draft(draft_id: str) -> dict[str, Any]:
    return _serialize_draft_snapshot(draft_id)


@app.post("/api/drafts/{draft_id}/join")
def join_draft(draft_id: str, payload: UserActionRequest) -> dict[str, Any]:
    with get_conn() as conn:
        draft = conn.execute("SELECT status FROM drafts WHERE id = ?", (draft_id,)).fetchone()
        if not draft:
            raise HTTPException(status_code=404, detail="Draft not found.")

        user = conn.execute("SELECT id FROM users WHERE id = ?", (payload.userId,)).fetchone()
        if not user:
            raise HTTPException(status_code=404, detail="User not found.")

        existing = conn.execute(
            "SELECT 1 FROM draft_users WHERE draft_id = ? AND user_id = ?",
            (draft_id, payload.userId),
        ).fetchone()
        if existing:
            return _serialize_draft_snapshot(draft_id)

        if draft["status"] != "lobby":
            raise HTTPException(status_code=409, detail="Draft has already started; cannot join.")

        conn.execute(
            """
            INSERT INTO draft_users (draft_id, user_id, role, draft_order_weight, joined_at)
            VALUES (?, ?, 'user', ?, ?)
            """,
            (draft_id, payload.userId, random.random(), utc_now_iso()),
        )

    broker.publish(draft_id, "member_joined")
    return _serialize_draft_snapshot(draft_id)


@app.post("/api/drafts/{draft_id}/randomize")
def randomize_order(draft_id: str, payload: UserActionRequest) -> dict[str, Any]:
    with get_conn() as conn:
        draft = conn.execute("SELECT status FROM drafts WHERE id = ?", (draft_id,)).fetchone()
        if not draft:
            raise HTTPException(status_code=404, detail="Draft not found.")
        if draft["status"] != "lobby":
            raise HTTPException(status_code=409, detail="Cannot randomize after the draft starts.")

        member = conn.execute(
            "SELECT role FROM draft_users WHERE draft_id = ? AND user_id = ?",
            (draft_id, payload.userId),
        ).fetchone()
        if not member or member["role"] != "admin":
            raise HTTPException(status_code=403, detail="Only the draft admin can randomize order.")

        rows = conn.execute("SELECT user_id FROM draft_users WHERE draft_id = ?", (draft_id,)).fetchall()
        user_ids = [r["user_id"] for r in rows]
        random.shuffle(user_ids)
        for idx, uid in enumerate(user_ids):
            weight = round((idx + random.uniform(0.05, 0.95)) / max(1, len(user_ids)), 4)
            conn.execute(
                "UPDATE draft_users SET draft_order_weight = ? WHERE draft_id = ? AND user_id = ?",
                (weight, draft_id, uid),
            )

    broker.publish(draft_id, "order_randomized")
    return _serialize_draft_snapshot(draft_id)


@app.post("/api/drafts/{draft_id}/start")
def start_draft(draft_id: str, payload: UserActionRequest) -> dict[str, Any]:
    with get_conn() as conn:
        draft = conn.execute("SELECT * FROM drafts WHERE id = ?", (draft_id,)).fetchone()
        if not draft:
            raise HTTPException(status_code=404, detail="Draft not found.")
        if draft["status"] != "lobby":
            raise HTTPException(status_code=409, detail="Draft has already started.")

        member = conn.execute(
            "SELECT role FROM draft_users WHERE draft_id = ? AND user_id = ?",
            (draft_id, payload.userId),
        ).fetchone()
        if not member or member["role"] != "admin":
            raise HTTPException(status_code=403, detail="Only the draft admin can start the draft.")

        user_rows = conn.execute(
            """
            SELECT u.id, u.display_name
            FROM draft_users du
            JOIN users u ON u.id = du.user_id
            WHERE du.draft_id = ?
            ORDER BY du.draft_order_weight ASC, du.joined_at ASC
            """,
            (draft_id,),
        ).fetchall()
        users = [{"id": r["id"], "displayName": r["display_name"]} for r in user_rows]
        if not users:
            raise HTTPException(status_code=409, detail="Draft needs at least one participant.")

        entry_data = get_entry_list(draft["tournament_id"])
        player_count = len(entry_data["entry_list"]) if entry_data else 0
        rounds = calculate_rounds(len(users), player_count, int(draft["rounds"]))
        slots = build_snake_order(users, rounds)

        conn.execute("DELETE FROM draft_picks WHERE draft_id = ?", (draft_id,))
        conn.executemany(
            """
            INSERT INTO draft_picks (draft_id, pick_number, round_number, user_id, username)
            VALUES (?, ?, ?, ?, ?)
            """,
            [(draft_id, s["pick_number"], s["round_number"], s["user_id"], s["username"]) for s in slots],
        )
        conn.execute(
            "UPDATE drafts SET status = 'in_progress', current_pick = 1, rounds = ? WHERE id = ?",
            (rounds, draft_id),
        )

    broker.publish(draft_id, "draft_started")
    return _serialize_draft_snapshot(draft_id)


@app.post("/api/drafts/{draft_id}/picks")
def make_pick(draft_id: str, payload: MakePickRequest) -> dict[str, Any]:
    with get_conn() as conn:
        draft = conn.execute("SELECT * FROM drafts WHERE id = ?", (draft_id,)).fetchone()
        if not draft:
            raise HTTPException(status_code=404, detail="Draft not found.")
        if draft["status"] != "in_progress":
            raise HTTPException(status_code=409, detail="Draft is not currently active.")

        current_pick = int(draft["current_pick"])
        slot = conn.execute(
            "SELECT * FROM draft_picks WHERE draft_id = ? AND pick_number = ?",
            (draft_id, current_pick),
        ).fetchone()
        if not slot:
            raise HTTPException(status_code=409, detail="No active pick slot found.")
        if slot["user_id"] != payload.userId:
            raise HTTPException(status_code=403, detail=f"It is {slot['username']}'s turn to pick.")

        entry_data = get_entry_list(draft["tournament_id"])
        players = entry_data["entry_list"] if entry_data else []
        player = next((p for p in players if int(p["player_id"]) == payload.playerId), None)
        if not player:
            raise HTTPException(status_code=404, detail="Player not found in tournament entry list.")

        already_picked = conn.execute(
            "SELECT username FROM draft_picks WHERE draft_id = ? AND player_id = ?",
            (draft_id, payload.playerId),
        ).fetchone()
        if already_picked:
            raise HTTPException(
                status_code=409,
                detail=f"Player has already been drafted by {already_picked['username']}.",
            )

        conn.execute(
            """
            UPDATE draft_picks
            SET player_id = ?, player_first_name = ?, player_last_name = ?,
                player_country = ?, picked_at = ?
            WHERE draft_id = ? AND pick_number = ?
            """,
            (
                player["player_id"],
                player["first_name"],
                player["last_name"],
                player["country"],
                utc_now_iso(),
                draft_id,
                current_pick,
            ),
        )

        total_picks = conn.execute(
            "SELECT COUNT(*) FROM draft_picks WHERE draft_id = ?",
            (draft_id,),
        ).fetchone()[0]
        if current_pick >= total_picks:
            conn.execute(
                "UPDATE drafts SET status = 'finished', current_pick = ? WHERE id = ?",
                (total_picks + 1, draft_id),
            )
        else:
            conn.execute(
                "UPDATE drafts SET current_pick = ? WHERE id = ?",
                (current_pick + 1, draft_id),
            )

    broker.publish(draft_id, "pick_made")
    return _serialize_draft_snapshot(draft_id)


@app.post("/api/drafts/{draft_id}/reset")
def reset_draft(draft_id: str, payload: UserActionRequest) -> dict[str, Any]:
    with get_conn() as conn:
        draft = conn.execute("SELECT id FROM drafts WHERE id = ?", (draft_id,)).fetchone()
        if not draft:
            raise HTTPException(status_code=404, detail="Draft not found.")

        member = conn.execute(
            "SELECT role FROM draft_users WHERE draft_id = ? AND user_id = ?",
            (draft_id, payload.userId),
        ).fetchone()
        if not member or member["role"] != "admin":
            raise HTTPException(status_code=403, detail="Only the draft admin can reset the draft.")

        conn.execute("DELETE FROM draft_picks WHERE draft_id = ?", (draft_id,))
        conn.execute(
            "UPDATE drafts SET status = 'lobby', current_pick = 0 WHERE id = ?",
            (draft_id,),
        )

    broker.publish(draft_id, "draft_reset")
    return _serialize_draft_snapshot(draft_id)


@app.get("/api/drafts/{draft_id}/events")
async def stream_draft_events(draft_id: str) -> StreamingResponse:
    async def event_stream() -> AsyncIterator[str]:
        try:
            async for event in broker.subscribe(draft_id):
                data = json.dumps({"event": event, "draftId": draft_id})
                yield f"data: {data}\n\n"
        except asyncio.CancelledError:
            return

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )
