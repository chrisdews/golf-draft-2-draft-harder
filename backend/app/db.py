from __future__ import annotations

import os
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Iterator

from app.mock_data import MOCK_USERS

DEFAULT_DB_PATH = Path(__file__).resolve().parent.parent / "golf_draft.db"


def get_db_path() -> Path:
    env_path = os.environ.get("GOLF_DRAFT_DB_PATH")
    return Path(env_path) if env_path else DEFAULT_DB_PATH


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


@contextmanager
def get_conn() -> Iterator[sqlite3.Connection]:
    db_path = get_db_path()
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(db_path), timeout=10.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA foreign_keys=ON;")
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db() -> None:
    with get_conn() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                display_name TEXT NOT NULL,
                email TEXT NOT NULL,
                avatar_initials TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS drafts (
                id TEXT PRIMARY KEY,
                draft_name TEXT NOT NULL,
                tour_id TEXT NOT NULL,
                season_id INTEGER NOT NULL,
                tournament_id TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'lobby',
                current_pick INTEGER NOT NULL DEFAULT 0,
                rounds INTEGER NOT NULL DEFAULT 0,
                created_by TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (created_by) REFERENCES users(id)
            );

            CREATE TABLE IF NOT EXISTS draft_users (
                draft_id TEXT NOT NULL,
                user_id TEXT NOT NULL,
                role TEXT NOT NULL CHECK(role IN ('admin', 'user')),
                draft_order_weight REAL NOT NULL,
                joined_at TEXT NOT NULL,
                PRIMARY KEY (draft_id, user_id),
                FOREIGN KEY (draft_id) REFERENCES drafts(id) ON DELETE CASCADE,
                FOREIGN KEY (user_id) REFERENCES users(id)
            );

            CREATE TABLE IF NOT EXISTS draft_picks (
                draft_id TEXT NOT NULL,
                pick_number INTEGER NOT NULL,
                round_number INTEGER NOT NULL,
                user_id TEXT NOT NULL,
                username TEXT NOT NULL,
                player_id INTEGER,
                player_first_name TEXT,
                player_last_name TEXT,
                player_country TEXT,
                picked_at TEXT,
                PRIMARY KEY (draft_id, pick_number),
                UNIQUE (draft_id, player_id),
                FOREIGN KEY (draft_id) REFERENCES drafts(id) ON DELETE CASCADE,
                FOREIGN KEY (user_id) REFERENCES users(id)
            );
            """
        )

        # Seed default mock users (idempotent).
        for u in MOCK_USERS:
            conn.execute(
                """
                INSERT OR IGNORE INTO users (id, display_name, email, avatar_initials)
                VALUES (?, ?, ?, ?)
                """,
                (u["id"], u["displayName"], u["email"], u["avatarInitials"]),
            )

        # Seed one ready-to-explore demo lobby draft (only if DB has no drafts yet).
        existing = conn.execute("SELECT COUNT(*) FROM drafts").fetchone()[0]
        if existing == 0:
            now = utc_now_iso()
            conn.execute(
                """
                INSERT INTO drafts (
                    id, draft_name, tour_id, season_id, tournament_id,
                    status, current_pick, rounds, created_by, created_at
                ) VALUES (?, ?, ?, ?, ?, 'lobby', 0, 4, ?, ?)
                """,
                ("masters-demo", "Masters Friends League", "2", 2027, "219", "user-chris", now),
            )
            demo_members = [
                ("masters-demo", "user-chris", "admin", 0.15, now),
                ("masters-demo", "user-alice", "user", 0.45, now),
                ("masters-demo", "user-bob", "user", 0.75, now),
            ]
            conn.executemany(
                """
                INSERT INTO draft_users (draft_id, user_id, role, draft_order_weight, joined_at)
                VALUES (?, ?, ?, ?, ?)
                """,
                demo_members,
            )
