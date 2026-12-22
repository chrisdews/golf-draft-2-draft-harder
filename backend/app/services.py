from __future__ import annotations

from typing import Any


def calculate_rounds(user_count: int, available_player_count: int, requested_rounds: int = 0) -> int:
    """Matches golf-draft v1 round sizing, capped by available players."""
    if user_count <= 0:
        raise ValueError("Draft must have at least one participant.")

    max_possible = max(1, available_player_count // user_count)
    if requested_rounds > 0:
        return min(requested_rounds, max_possible)

    # Same curve as v1, kept compact for mock fields.
    if user_count < 3:
        base = 6
    elif user_count < 4:
        base = 5
    elif user_count < 7:
        base = 4
    elif user_count < 11:
        base = 3
    else:
        base = 2
    return min(base, max_possible)


def build_snake_order(users: list[dict[str, Any]], rounds: int) -> list[dict[str, Any]]:
    """Build snake draft pick slots (round 1: 1..N, round 2: N..1, ...)."""
    if not users:
        raise ValueError("Cannot build draft order without participants.")
    if rounds <= 0:
        raise ValueError("Rounds must be positive.")

    user_count = len(users)
    slots: list[dict[str, Any]] = []
    pick_number = 0
    for round_number in range(1, rounds + 1):
        order = users if round_number % 2 == 1 else list(reversed(users))
        for user in order:
            pick_number += 1
            slots.append(
                {
                    "pick_number": pick_number,
                    "round_number": round_number,
                    "user_id": user["id"],
                    "username": user["displayName"],
                }
            )
    assert len(slots) == user_count * rounds
    return slots


def compute_standings(
    users: list[dict[str, Any]],
    picks: list[dict[str, Any]],
    leaderboard: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    """Rank draft participants by the combined score to par of their drafted golfers."""
    scores_by_player: dict[int, int] = {
        int(entry["player_id"]): int(entry["total_to_par"])
        for entry in leaderboard
    }
    by_user: dict[str, dict[str, Any]] = {
        u["id"]: {
            "userId": u["id"],
            "displayName": u["displayName"],
            "totalToPar": 0,
            "draftedCount": 0,
            "players": [],
        }
        for u in users
    }
    for pick in picks:
        player_id = pick.get("player_id")
        if player_id is None:
            continue
        user_entry = by_user.get(pick["userId"])
        if not user_entry:
            continue
        score = scores_by_player.get(int(player_id), 0)
        user_entry["totalToPar"] += score
        user_entry["draftedCount"] += 1
        user_entry["players"].append(
            {
                "player_id": player_id,
                "name": f"{pick['player_first_name']} {pick['player_last_name']}".strip(),
                "totalToPar": score,
            }
        )

    ranked = sorted(
        by_user.values(),
        key=lambda row: (row["totalToPar"], -row["draftedCount"], row["displayName"]),
    )
    for idx, row in enumerate(ranked, start=1):
        row["rank"] = idx
    return ranked
