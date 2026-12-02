# Anime TV Tracker v1.0.0

![Version](https://img.shields.io/badge/version-v1.0.0-e11d48?style=for-the-badge)
![Node.js](https://img.shields.io/badge/Node.js-22%20%2B%20SQLite%20WAL-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19%20%2B%20Vite-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Security](https://img.shields.io/badge/Security-Helmet%20%2B%20Zod%20%2B%20RateLimit-0ea5e9?style=for-the-badge)
![Docker](https://img.shields.io/badge/Docker-Non--Root%20Read--Only-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-10b981?style=for-the-badge)

Full-stack **Anime & TV Tracking, Community Clubs, and Genre-Affinity Recommendation Platform** built with **React 19 + Vite**, **Node.js 22 + Express + Zod + Pino**, **SQLite WAL Persistence** (plus optional MongoDB & Jikan v4 live sync + optional Gemini Pro explainer).

---

## Live Interactive Demo

![Anime TV Tracker Demo](docs/demo.gif)

<details>
<summary>Full-Resolution Catalog & Watchlist Screenshot</summary>

![Anime TV Tracker Catalog](docs/screenshot.png)

</details>

---

## System Architecture

```mermaid
flowchart TD
    UI["React 19 SPA (Vite + Router v7)"] -->|"Bearer JWT + Zod JSON"| API["Express 4 Gateway (backend/app.js)"]
    API -->|"Helmet CSP + CORS + RateLimit"| SEC["Security Middleware"]
    API --> AUTH["Auth & scrypt/bcrypt JWT (routes/auth.js)"]
    API --> SHOWS["Catalog + Jikan v4 Sync (routes/shows.js)"]
    API --> WL["Per-User Watchlist & Analytics (routes/users.js)"]
    API --> CLUBS["Spoiler-Safe Watch Clubs (routes/clubs.js)"]
    API --> RECS["Cosine Genre + Gemini Recommender (routes/recs.js)"]
    SHOWS & WL & CLUBS & AUTH --> DB[("Node 22 SQLite WAL\n(sqliteStore.js)")]
    RECS -->|"Optional Key"| GEM["Google Gemini Pro API"]
    SHOWS -->|"Free Anime Metadata"| JIK["Jikan v4 / MyAnimeList API"]
```

---

## Key Engineering Highlights

- **Per-User Watchlist & Progress Isolation**: Episode progress (`currentEpisode`) and watchlist statuses (`Watching`, `Completed`, `Plan to Watch`, `On Hold`, `Dropped`) persist cleanly per authenticated user in `watchlist_entries`.
- **Zero-Database-Boot Friction**: Runs out of the box on Node 22 native `node:sqlite` (`WAL` mode at `DATA_DIR/anime_tracker.db`) while optionally supporting external `MONGO_URI`.
- **Live Jikan v4 Anime Sync & Optional Gemini Explainer**: Import new series directly from MyAnimeList via Jikan v4 or get tailored genre recommendations backed by cosine genre overlap.
- **Spoiler-Safe Community Clubs & Watch Analytics**: Create/join discussion clubs with toggleable spoiler redaction and inspect pure-CSS/SVG status & genre analytics.
- **Security Hardened**: Ephemeral CSPRNG fallback JWT secret (`0` hardcoded Compose/source secrets), Zod request validation, Helmet CSP, non-wildcard CORS allowlist, Pino structured logging, and non-root `--read-only` Docker.

---

## Setup & Deployment

### Local Development
```bash
cp .env.example backend/.env
cd backend && npm install && npm test
npm start
# In a second terminal:
cd frontend && npm install && npm run dev
```

### Docker & Docker Compose
```bash
docker compose up --build -d
curl -s http://127.0.0.1:8000/api/healthz
```

### Kubernetes, Render & VM
- **Kubernetes**: `kubectl apply -f k8s/namespace.yaml -f k8s/configmap.yaml -f k8s/deployment.yaml -f k8s/service.yaml`
- **Render**: Configured in [render.yaml](render.yaml)
- **Ubuntu VM**: Automated provisioning via [deploy/vm/bootstrap.sh](deploy/vm/bootstrap.sh)

---

## Testing & Verification

```bash
cd backend && npm test
```
Runs the Node native integration test suite covering security headers, Zod input rejection, user auth, watchlist persistence across server restarts, review average recalculation, clubs, and genre recommendations.

Licensed under the [MIT License](LICENSE).
