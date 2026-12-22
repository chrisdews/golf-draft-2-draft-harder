from __future__ import annotations

from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.services import build_snake_order, calculate_rounds


@pytest.fixture()
def client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    db_file = tmp_path / "test_golf_draft.db"
    monkeypatch.setenv("GOLF_DRAFT_DB_PATH", str(db_file))
    with TestClient(app) as test_client:
        yield test_client


def test_snake_order_reverses_even_rounds() -> None:
    users = [
        {"id": "u1", "displayName": "A"},
        {"id": "u2", "displayName": "B"},
        {"id": "u3", "displayName": "C"},
    ]
    slots = build_snake_order(users, rounds=3)
    assert [s["user_id"] for s in slots] == [
        "u1", "u2", "u3",  # round 1
        "u3", "u2", "u1",  # round 2
        "u1", "u2", "u3",  # round 3
    ]
    assert [s["pick_number"] for s in slots] == list(range(1, 10))


def test_calculate_rounds_caps_to_available_players() -> None:
    assert calculate_rounds(user_count=4, available_player_count=10) == 2
    assert calculate_rounds(user_count=2, available_player_count=24, requested_rounds=3) == 3
    assert calculate_rounds(user_count=2, available_player_count=24) == 6


def test_full_mocked_draft_journey(client: TestClient) -> None:
    # Health & tours/fixtures
    assert client.get("/health").json() == {"status": "ok"}
    tours = client.get("/api/tours").json()["tours"]
    assert len(tours) == 2
    assert all(t["active"] for t in tours)

    fixtures = client.get("/api/tours/2/seasons/2027/fixtures").json()["fixtures"]
    assert all(f["type"] == "Stroke Play" for f in fixtures)

    # Create draft as Chris (admin)
    created = client.post(
        "/api/drafts",
        json={
            "draftName": "Test League",
            "tourId": "2",
            "seasonId": 2027,
            "tournamentId": "219",
            "userId": "user-chris",
            "rounds": 2,
        },
    )
    assert created.status_code == 201
    draft_id = created.json()["draft"]["id"]

    # Join as Alice (and verify duplicate join is idempotent)
    joined = client.post(f"/api/drafts/{draft_id}/join", json={"userId": "user-alice"})
    assert joined.status_code == 200
    assert len(joined.json()["users"]) == 2
    joined_again = client.post(f"/api/drafts/{draft_id}/join", json={"userId": "user-alice"})
    assert joined_again.status_code == 200
    assert len(joined_again.json()["users"]) == 2

    # Non-admin cannot randomize or start
    assert client.post(f"/api/drafts/{draft_id}/randomize", json={"userId": "user-alice"}).status_code == 403
    assert client.post(f"/api/drafts/{draft_id}/start", json={"userId": "user-alice"}).status_code == 403

    # Admin randomizes & starts
    assert client.post(f"/api/drafts/{draft_id}/randomize", json={"userId": "user-chris"}).status_code == 200
    started = client.post(f"/api/drafts/{draft_id}/start", json={"userId": "user-chris"})
    assert started.status_code == 200
    state = started.json()
    assert state["draft"]["status"] == "in_progress"
    assert state["draft"]["totalPicks"] == 4

    # Out-of-turn pick rejected
    turn_user = state["currentTurn"]["userId"]
    other_user = "user-alice" if turn_user == "user-chris" else "user-chris"
    assert (
        client.post(f"/api/drafts/{draft_id}/picks", json={"userId": other_user, "playerId": 1001}).status_code == 403
    )

    # First pick succeeds, duplicate player rejected
    first_pick = client.post(f"/api/drafts/{draft_id}/picks", json={"userId": turn_user, "playerId": 1001})
    assert first_pick.status_code == 200
    state = first_pick.json()
    assert (
        client.post(
            f"/api/drafts/{draft_id}/picks",
            json={"userId": state["currentTurn"]["userId"], "playerId": 1001},
        ).status_code
        == 409
    )

    # Complete remaining 3 picks
    for player_id in (1002, 1003, 1004):
        res = client.post(
            f"/api/drafts/{draft_id}/picks",
            json={"userId": state["currentTurn"]["userId"], "playerId": player_id},
        )
        assert res.status_code == 200
        state = res.json()

    assert state["draft"]["status"] == "finished"
    assert state["draft"]["draftFinished"] is True
    assert state["currentTurn"] is None
    assert sum(row["draftedCount"] for row in state["standings"]) == 4

    # Cannot join after draft finished
    assert client.post(f"/api/drafts/{draft_id}/join", json={"userId": "user-bob"}).status_code == 409

    # Non-admin cannot reset; admin resets back to lobby
    assert client.post(f"/api/drafts/{draft_id}/reset", json={"userId": "user-alice"}).status_code == 403
    reset = client.post(f"/api/drafts/{draft_id}/reset", json={"userId": "user-chris"})
    assert reset.status_code == 200
    assert reset.json()["draft"]["status"] == "lobby"
    assert reset.json()["draft"]["totalPicks"] == 0
