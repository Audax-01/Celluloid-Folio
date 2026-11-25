"""FastAPI + Pydantic backend for Celluloid Folio."""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from database import get_connection, init_db

app = FastAPI(
    title="Celluloid Folio API",
    version="1.1.0",
    description="Python + FastAPI + SQLite archive backend for cinema, cast filmographies, box office ledgers, and release alerts.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

MOOD_RULES: dict[str, tuple[set[str], int]] = {
    "intense": (
        {"Thriller", "Psychological Thriller", "Crime", "Tragedy", "Historical Thriller", "Espionage", "Horror", "Gangster", "Action"},
        88,
    ),
    "melancholic": (
        {"Romance", "Drama", "Period Drama", "Art House", "Gothic Romance", "Literary"},
        84,
    ),
    "whimsical": (
        {"Comedy", "Capers", "Fantasy", "Animation", "Adventure", "Satire", "Family"},
        85,
    ),
    "cerebral": (
        {"Sci-Fi", "Epic", "Mystery", "Political Tragedy", "Ecological Epic"},
        73,
    ),
    "noir": (
        {"Neo-Noir", "Southern Gothic", "Crime", "Mystery", "Psychological Drama"},
        88,
    ),
}


class ReviewPayload(BaseModel):
    work_id: str = Field(min_length=1, max_length=120)
    rating: int = Field(ge=1, le=10)
    note: str = Field(default="", max_length=2000)


class AlertPayload(BaseModel):
    work_id: str = Field(min_length=1, max_length=120)


@app.on_event("startup")
def on_startup() -> None:
    init_db()


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok", "stack": "python-fastapi-sqlite"}


@app.get("/api/works")
def list_works(
    format: Optional[str] = Query(default=None),
    genre: Optional[str] = Query(default=None),
    mood: Optional[str] = Query(default=None),
    q: Optional[str] = Query(default=None),
    sort: Optional[str] = Query(default="curated"),
) -> list[dict]:
    init_db()
    with get_connection() as conn:
        rows = conn.execute("SELECT * FROM works").fetchall()

    results = []
    mood_rule = MOOD_RULES.get(mood.lower()) if mood else None
    needle = q.strip().lower() if q else ""

    for row in rows:
        item = dict(row)
        item["genres"] = json.loads(item.pop("genres_json"))
        if format and format.lower() != "all":
            if format.lower() == "upcoming":
                if not (item["status"].startswith("Upcoming") or item["status"].startswith("New Release")):
                    continue
            elif item["format"].lower() != format.lower():
                continue
        if genre and genre != "All Genres" and genre not in item["genres"]:
            continue
        if mood_rule:
            allowed_genres, min_score = mood_rule
            if item["critic_score"] < min_score or not any(g in allowed_genres for g in item["genres"]):
                continue
        if needle:
            haystack = f"{item['title']} {item['director_name']} {item['composer']}".lower()
            if needle not in haystack:
                continue
        results.append(item)

    if sort == "year":
        results.sort(key=lambda w: w["year"], reverse=True)
    elif sort == "critic":
        results.sort(key=lambda w: w["critic_score"], reverse=True)
    elif sort == "gross":
        results.sort(key=lambda w: w["worldwide_gross_millions"], reverse=True)

    return results


@app.get("/api/works/{work_id}")
def get_work(work_id: str) -> dict:
    init_db()
    with get_connection() as conn:
        row = conn.execute("SELECT * FROM works WHERE id = ?", (work_id,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Work not found")
    item = dict(row)
    item["genres"] = json.loads(item.pop("genres_json"))
    return item


@app.get("/api/upcoming")
def list_upcoming(
    month: Optional[str] = Query(default=None),
    genre: Optional[str] = Query(default=None),
) -> list[dict]:
    init_db()
    with get_connection() as conn:
        rows = conn.execute(
            "SELECT * FROM works WHERE status LIKE 'Upcoming%' OR status LIKE 'New Release%'"
        ).fetchall()
    results = []
    for row in rows:
        item = dict(row)
        item["genres"] = json.loads(item.pop("genres_json"))
        if month and month != "All Months" and item.get("release_month") != month:
            continue
        if genre and genre != "All Genres" and genre not in item["genres"]:
            continue
        results.append(item)
    return results


@app.get("/api/filmography/{person_type}/{person_id}")
def get_filmography(person_type: str, person_id: str) -> list[dict]:
    if person_type not in {"director", "actor"}:
        raise HTTPException(status_code=400, detail="person_type must be 'director' or 'actor'")
    init_db()
    with get_connection() as conn:
        rows = conn.execute(
            """
            SELECT title, role, format, release_year, work_id
            FROM filmography_credits
            WHERE person_type = ? AND person_id = ?
            ORDER BY release_year ASC
            """,
            (person_type, person_id),
        ).fetchall()
    return [dict(r) for r in rows]


@app.get("/api/reviews")
def list_reviews() -> dict[str, dict]:
    init_db()
    with get_connection() as conn:
        rows = conn.execute(
            "SELECT work_id, rating, note, updated_at FROM user_reviews"
        ).fetchall()
    return {
        row["work_id"]: {
            "workId": row["work_id"],
            "rating": row["rating"],
            "note": row["note"],
            "updatedAt": row["updated_at"],
        }
        for row in rows
    }


@app.post("/api/reviews")
def save_review(payload: ReviewPayload) -> dict:
    init_db()
    now = datetime.now(timezone.utc).isoformat()
    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO user_reviews (work_id, rating, note, updated_at)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(work_id) DO UPDATE SET
                rating = excluded.rating,
                note = excluded.note,
                updated_at = excluded.updated_at
            """,
            (payload.work_id, payload.rating, payload.note.strip(), now),
        )
        conn.commit()
    return {
        "workId": payload.work_id,
        "rating": payload.rating,
        "note": payload.note.strip(),
        "updatedAt": now,
    }


@app.get("/api/alerts")
def list_alerts() -> list[str]:
    init_db()
    with get_connection() as conn:
        rows = conn.execute("SELECT work_id FROM release_alerts ORDER BY created_at ASC").fetchall()
    return [row["work_id"] for row in rows]


@app.post("/api/alerts")
def toggle_alert(payload: AlertPayload) -> dict:
    init_db()
    with get_connection() as conn:
        existing = conn.execute(
            "SELECT work_id FROM release_alerts WHERE work_id = ?", (payload.work_id,)
        ).fetchone()
        if existing:
            conn.execute("DELETE FROM release_alerts WHERE work_id = ?", (payload.work_id,))
            conn.commit()
            return {"work_id": payload.work_id, "subscribed": False}
        now = datetime.now(timezone.utc).isoformat()
        conn.execute(
            "INSERT INTO release_alerts (work_id, created_at) VALUES (?, ?)",
            (payload.work_id, now),
        )
        conn.commit()
    return {"work_id": payload.work_id, "subscribed": True}


dist_dir = Path(__file__).resolve().parent.parent / "dist"
if dist_dir.exists():
    app.mount("/", StaticFiles(directory=str(dist_dir), html=True), name="static")
