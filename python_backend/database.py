"""SQLite relational database layer for Celluloid Folio."""

from __future__ import annotations

import json
import sqlite3
from pathlib import Path
from typing import Any

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "celluloid_folio.db"
SEED_PATH = BASE_DIR / "seed_data.json"


def get_connection(db_path: Path = DB_PATH) -> sqlite3.Connection:
    conn = sqlite3.connect(str(db_path))
    conn.row_factory = sqlite3.Row
    return conn


def init_db(db_path: Path = DB_PATH) -> None:
    with get_connection(db_path) as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS works (
                id TEXT PRIMARY KEY,
                accession_number TEXT NOT NULL,
                title TEXT NOT NULL,
                year INTEGER NOT NULL,
                release_date_label TEXT NOT NULL,
                release_month TEXT,
                format TEXT NOT NULL,
                status TEXT NOT NULL,
                genres_json TEXT NOT NULL,
                director_id TEXT NOT NULL,
                director_name TEXT NOT NULL,
                synopsis TEXT NOT NULL,
                critic_score INTEGER NOT NULL,
                audience_score INTEGER NOT NULL,
                budget_millions REAL NOT NULL,
                worldwide_gross_millions REAL NOT NULL,
                roi_multiple REAL NOT NULL,
                theme_title TEXT NOT NULL,
                composer TEXT NOT NULL,
                dialogue_quote TEXT NOT NULL,
                dialogue_speaker TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS filmography_credits (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                person_type TEXT NOT NULL, -- 'director' | 'actor'
                person_id TEXT NOT NULL,
                person_name TEXT NOT NULL,
                title TEXT NOT NULL,
                role TEXT NOT NULL,
                format TEXT NOT NULL,
                release_year INTEGER NOT NULL,
                work_id TEXT
            );

            CREATE TABLE IF NOT EXISTS user_reviews (
                work_id TEXT PRIMARY KEY,
                rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 10),
                note TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS release_alerts (
                work_id TEXT PRIMARY KEY,
                created_at TEXT NOT NULL
            );
            """
        )
        seed_if_needed(conn)


def seed_if_needed(conn: sqlite3.Connection) -> None:
    if not SEED_PATH.exists():
        return

    seed_payload = json.loads(SEED_PATH.read_text(encoding="utf-8"))
    works_data: list[dict[str, Any]] = seed_payload.get("works", [])
    credits_data: list[dict[str, Any]] = seed_payload.get("credits", [])

    existing_works = conn.execute("SELECT COUNT(*) FROM works").fetchone()[0]
    existing_credits = conn.execute("SELECT COUNT(*) FROM filmography_credits").fetchone()[0]

    if existing_works < len(works_data):
        work_rows = [
            (
                w["id"],
                w["accession_number"],
                w["title"],
                int(w["year"]),
                w["release_date_label"],
                w.get("release_month"),
                w["format"],
                w["status"],
                json.dumps(w["genres"]),
                w["director_id"],
                w["director_name"],
                w["synopsis"],
                int(w["critic_score"]),
                int(w["audience_score"]),
                float(w["budget_millions"]),
                float(w["worldwide_gross_millions"]),
                float(w["roi_multiple"]),
                w["theme_title"],
                w["composer"],
                w["dialogue_quote"],
                w["dialogue_speaker"],
            )
            for w in works_data
        ]
        conn.executemany(
            """
            INSERT OR REPLACE INTO works (
                id, accession_number, title, year, release_date_label, release_month,
                format, status, genres_json, director_id, director_name, synopsis,
                critic_score, audience_score, budget_millions, worldwide_gross_millions,
                roi_multiple, theme_title, composer, dialogue_quote, dialogue_speaker
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            work_rows,
        )

    if existing_credits < len(credits_data):
        conn.execute("DELETE FROM filmography_credits")
        credit_rows = [
            (
                c["person_type"],
                c["person_id"],
                c["person_name"],
                c["title"],
                c["role"],
                c["format"],
                int(c["release_year"]),
                c.get("work_id"),
            )
            for c in credits_data
        ]
        conn.executemany(
            """
            INSERT INTO filmography_credits (
                person_type, person_id, person_name, title, role, format, release_year, work_id
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            credit_rows,
        )

    conn.commit()
