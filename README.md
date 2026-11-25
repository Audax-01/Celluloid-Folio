# Celluloid Folio

A dark-gallery cinema and television archive cataloging **250 curated films and series** with 3D-tilting spatial exploration, interactive constellations, hover soundtrack previews, 25+ director and cast filmographies, box office economics, and a persistent SQLite backend.

## Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Three.js (WebGL + CSS3DRenderer), Vite, Lucide Icons, Web Audio API + HTML5 Audio Engine
- **Python Backend (`python_backend/`)**: Python 3.11+, FastAPI, Pydantic, SQLite (`database.py`, `app.py`, `seed_data.json`), plus a zero-dependency standard-library fallback server (`stdlib_server.py`)

## Features

- **3D Curved 35mm Filmstrip & `REC` Viewfinder Entrance**: Interactive 3D twisting celluloid filmstrip sampling 30 randomized films per visit with sprocket perforations, 35% soft-focus blur, scroll-reactive kinetic glow, 24fps projector flicker, CSS dust & scratches overlay, synthesized 35mm film-rolling audio, and a 1-second black `● REC` 24fps camera viewfinder transition into the archive.
- **`[ Grid ]` 3D Parallax Infinite Canvas**: Drag, scroll, or flick through a seamless toroidal tapestry of 250 titles with cursor-tracking 3D perspective tilt, depth-shifted poster parallax, and optical glass sheen.
- **`[ List ]` Editorial Index + Sticky Preview**: Rapid hover-inversion archive index paired with a sticky poster & soundtrack preview plate.
- **`[ Constellation ]` Organic Celestial Star Map**: Seeded constellation map with stellar magnitudes, background starfield, skeletal cluster filaments, *Celestial Drift*, *Shuffle Sky*, *Blind Draw*, and *Orbit Bridge* shortest-path tracing.
- **Hover Soundtrack Previews**: Hover any poster, list row, or star to preview its signature song or score theme (with automatic Web Audio motif fallback), controlled by a single music-wave mute/unmute toggle.
- **Watch Picker & Watchlist**: Runtime-and-mood nightly recommender with a live credits-roll finish clock, personal rating summaries, release alerts, and clipboard watchlist sharing.
- **Dossiers, Filmographies & Slate & Ledger**: Principal cast notes, critic consensus, personal persisted ratings/notes, clickable director and actor filmographies, 2026–2027 upcoming calendar alerts, interactive Budget vs. Box Office scatter plot, and Double Feature salon.
- **Keyboard Shortcuts**: `1–5` switch rooms, `/` search, `M` mute/unmute, `R` surprise pick, `?` shortcuts modal, `Esc` close.

## Run Locally

### Option A: Frontend Dev Mode (Hot-Reload, Port 3000)

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. (Reviews, watchlist, and release alerts work offline via `localStorage` automatically.)

### Option B: Full Stack with Python FastAPI + SQLite (Port 8000)

```bash
# 1. Build frontend production bundle
npm install
npm run build

# 2. Start Python backend (auto-creates & seeds SQLite with 250 works from seed_data.json)
cd python_backend
python3 -m venv .venv
source .venv/bin/activate   # On Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app:app --host 0.0.0.0 --port 8000
```

Or run the zero-dependency Python 3.11+ standard-library server directly:

```bash
npm run build
python3 python_backend/stdlib_server.py
```

Open `http://localhost:8000`.

## Uploading to GitHub

1. Initialize Git (if needed) and push:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: Celluloid Folio 250-title cinema archive"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
2. `.gitignore` excludes `node_modules/`, `dist/`, `.venv/`, `__pycache__/`, and local `.db`/`.env` files while committing `python_backend/seed_data.json` so anyone cloning the repo auto-generates the full 250-work SQLite database on first launch.
