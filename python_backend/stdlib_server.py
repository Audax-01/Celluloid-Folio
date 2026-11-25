"""Zero-dependency Python 3.11 HTTP + SQLite server for Celluloid Folio.

Run directly with:
    python3 python_backend/stdlib_server.py
"""

from __future__ import annotations

import json
import mimetypes
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from database import get_connection, init_db

ROOT_DIR = Path(__file__).resolve().parent.parent
DIST_DIR = ROOT_DIR / "dist"
MAX_BODY_BYTES = 16384


class FolioHandler(BaseHTTPRequestHandler):
    def _send_json(self, status: int, payload: object) -> None:
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self) -> None:
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        if parsed.path == "/api/health":
            self._send_json(200, {"status": "ok", "stack": "python-stdlib-sqlite"})
            return

        if parsed.path == "/api/works":
            qs = parse_qs(parsed.query)
            fmt = qs.get("format", [None])[0]
            with get_connection() as conn:
                rows = conn.execute("SELECT * FROM works ORDER BY year DESC").fetchall()
            data = []
            for r in rows:
                item = dict(r)
                item["genres"] = json.loads(item.pop("genres_json"))
                if fmt and item["format"].lower() != fmt.lower():
                    continue
                data.append(item)
            self._send_json(200, data)
            return

        if parsed.path == "/api/upcoming":
            qs = parse_qs(parsed.query)
            month = qs.get("month", [None])[0]
            genre = qs.get("genre", [None])[0]
            with get_connection() as conn:
                rows = conn.execute(
                    "SELECT * FROM works WHERE status LIKE 'Upcoming%' OR status LIKE 'New Release%'"
                ).fetchall()
            data = []
            for r in rows:
                item = dict(r)
                item["genres"] = json.loads(item.pop("genres_json"))
                if month and month != "All Months" and item.get("release_month") != month:
                    continue
                if genre and genre != "All Genres" and genre not in item["genres"]:
                    continue
                data.append(item)
            self._send_json(200, data)
            return

        if parsed.path.startswith("/api/filmography/"):
            parts = parsed.path.strip("/").split("/")
            if len(parts) == 4:
                _, _, person_type, person_id = parts
                if person_type not in {"director", "actor"}:
                    self._send_json(400, {"error": "Invalid person_type"})
                    return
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
                self._send_json(200, [dict(r) for r in rows])
                return

        if parsed.path == "/api/reviews":
            with get_connection() as conn:
                rows = conn.execute(
                    "SELECT work_id, rating, note, updated_at FROM user_reviews"
                ).fetchall()
            self._send_json(
                200,
                {
                    r["work_id"]: {
                        "workId": r["work_id"],
                        "rating": r["rating"],
                        "note": r["note"],
                        "updatedAt": r["updated_at"],
                    }
                    for r in rows
                },
            )
            return

        if parsed.path == "/api/alerts":
            with get_connection() as conn:
                rows = conn.execute(
                    "SELECT work_id FROM release_alerts ORDER BY created_at ASC"
                ).fetchall()
            self._send_json(200, [r["work_id"] for r in rows])
            return

        # Serve built frontend assets from dist/ if available
        if DIST_DIR.exists():
            dist_root = DIST_DIR.resolve()
            rel = parsed.path.lstrip("/") or "index.html"
            target = (dist_root / rel).resolve()
            if not target.is_relative_to(dist_root) or not target.is_file():
                target = dist_root / "index.html"
            content_type, _ = mimetypes.guess_type(str(target))
            raw = target.read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", content_type or "application/octet-stream")
            self.send_header("Content-Length", str(len(raw)))
            self.end_headers()
            self.wfile.write(raw)
            return

        self._send_json(404, {"error": "Not found. Run 'npm run build' to serve static UI."})

    def do_POST(self) -> None:
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            self._send_json(400, {"error": "Invalid Content-Length"})
            return

        if length <= 0 or length > MAX_BODY_BYTES:
            self._send_json(400, {"error": "Invalid payload size"})
            return

        try:
            body = json.loads(self.rfile.read(length))
        except json.JSONDecodeError:
            self._send_json(400, {"error": "Malformed JSON"})
            return

        if not isinstance(body, dict):
            self._send_json(400, {"error": "JSON object expected"})
            return

        if self.path == "/api/reviews":
            work_id = str(body.get("work_id", "")).strip()
            note = str(body.get("note", "")).strip()[:2000]
            try:
                rating = int(body.get("rating", 0))
            except (TypeError, ValueError):
                self._send_json(400, {"error": "rating must be an integer 1-10"})
                return
            if not work_id or rating < 1 or rating > 10:
                self._send_json(400, {"error": "work_id and rating (1-10) required"})
                return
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
                    (work_id, rating, note, now),
                )
                conn.commit()
            self._send_json(200, {"workId": work_id, "rating": rating, "note": note, "updatedAt": now})
            return

        if self.path == "/api/alerts":
            work_id = str(body.get("work_id", "")).strip()
            if not work_id:
                self._send_json(400, {"error": "work_id required"})
                return
            now = datetime.now(timezone.utc).isoformat()
            with get_connection() as conn:
                existing = conn.execute(
                    "SELECT work_id FROM release_alerts WHERE work_id = ?", (work_id,)
                ).fetchone()
                if existing:
                    conn.execute("DELETE FROM release_alerts WHERE work_id = ?", (work_id,))
                    conn.commit()
                    self._send_json(200, {"work_id": work_id, "subscribed": False})
                    return
                conn.execute(
                    "INSERT INTO release_alerts (work_id, created_at) VALUES (?, ?)",
                    (work_id, now),
                )
                conn.commit()
            self._send_json(200, {"work_id": work_id, "subscribed": True})
            return

        self._send_json(404, {"error": "Unknown endpoint"})


def main() -> None:
    init_db()
    server = ThreadingHTTPServer(("0.0.0.0", 8000), FolioHandler)
    print("Celluloid Folio Python server running at http://localhost:8000")
    server.serve_forever()


if __name__ == "__main__":
    main()
