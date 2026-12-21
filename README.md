<div align="center">

# Multi-Camera Traffic Monitoring — Web Console

**A React operations console for traffic cameras: live camera map, vehicle tracking, human-reviewed licence-plate evidence, counting lines, watchlists, alerts and reports — in one interface.**

[![Live demo](https://img.shields.io/badge/live%20demo-traffic--monitor--frontend.vercel.app-22c55e?style=for-the-badge&logo=vercel&logoColor=white)](https://traffic-monitor-frontend.vercel.app)

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![React Router](https://img.shields.io/badge/React%20Router-7-CA4245?logo=reactrouter&logoColor=white)](https://reactrouter.com/)
[![Leaflet](https://img.shields.io/badge/Maps-Leaflet-199900?logo=leaflet&logoColor=white)](https://leafletjs.com/)
[![Recharts](https://img.shields.io/badge/Charts-Recharts-8884d8)](https://recharts.org/)
[![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688?logo=fastapi&logoColor=white)](https://github.com/Harsh28-raj/ml_module)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-pgvector-4169E1?logo=postgresql&logoColor=white)](https://github.com/pgvector/pgvector)
[![Vercel](https://img.shields.io/badge/deployed%20on-Vercel-000000?logo=vercel&logoColor=white)](https://traffic-monitor-frontend.vercel.app)
[![Render](https://img.shields.io/badge/API%20on-Render-46E3B7?logo=render&logoColor=black)](https://render.com/)

[Live demo](https://traffic-monitor-frontend.vercel.app) ·
[Backend repo](https://github.com/Harsh28-raj/ml_module) ·
[Demo video](docs/media/demo-tour.mp4) ·
[Roadmap](https://github.com/Harsh28-raj/ml_module/blob/main/docs/ROADMAP.md)

<img src="docs/media/demo-tour.gif" alt="Animated tour of the traffic monitoring console" width="900">

</div>

---

## Table of contents

- [Live demo](#live-demo)
- [Demo video](#demo-video)
- [Features](#features)
- [Screenshots](#screenshots)
- [Architecture](#architecture)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Local development](#local-development)
- [Deployment](#deployment)
- [Checks](#checks)
- [Limitations](#honest-limitations)

## Live demo

**https://traffic-monitor-frontend.vercel.app**

- Sign-in is required. **Ask the maintainer for demo credentials.**
- The hosted site shows **demo data**: Delhi camera locations, vehicles, detections with synthetic plate images labelled *DEMO*, OCR reviews, watchlist entries, line crossings and alerts.
- To load or refresh it, run these from the [backend repo](https://github.com/Harsh28-raj/ml_module) with `DATABASE_URL` set: `python scripts/seed_demo_extras.py clear`, `python scripts/manage_demo.py reset`, `python scripts/seed_demo_extras.py seed`.
- The API runs on Render's free tier and sleeps when idle; the login screen shows *Waking server…* while it starts (30 s to about 2 minutes).

## Demo video

<p align="center">
  <a href="docs/media/demo-tour.mp4">
    <img src="docs/media/video-thumbnail.jpg" alt="Watch the demo video (MP4)" width="720">
  </a>
  <br><sub>▶ Click the thumbnail to watch a short screen recording of the console (MP4)</sub>
</p>

## Features

| Area | What you can do |
| --- | --- |
| **Overview** | Headline counts, recent activity and system status at a glance |
| **Camera map** | Grouped camera markers, filters, saved areas, previews and GeoJSON export on OpenStreetMap tiles |
| **Live cameras** | Camera and demo-stream viewing |
| **Video analysis** | Upload a video or image for detection, tracking and plate OCR (needs a backend with ML enabled) |
| **Processing** | Job queue with stages, progress, metrics, cancel / retry and retained-input removal |
| **OCR review** | Correct plate readings beside the source crop; the original prediction and audit history are kept |
| **Evidence search** | Filter detections and see exact human-verified plate sightings across cameras |
| **Vehicle tracking** | Vehicle sightings and trajectory views across camera locations |
| **Traffic analytics** | Charts of traffic and camera activity, including line-crossing counts |
| **Calibration** | Opt-in road regions and finite, directional counting lines per camera |
| **Watchlist & alerts** | Plate watchlist with expiry and history; acknowledge and resolve reviewed alerts |
| **Reports** | Filtered detection reports with CSV export |
| **Administration** | Camera health / configuration, access audit and preview-first evidence retention cleanup |
| **AI query** | Natural-language style query page over the existing data |

Role-aware UI: viewers read, operators process and review, administrators configure.

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/media/screenshots/dashboard.png" alt="Overview dashboard"><br><sub><b>Overview</b></sub></td>
    <td width="50%"><img src="docs/media/screenshots/camera-map.png" alt="Camera map"><br><sub><b>Camera map</b></sub></td>
  </tr>
  <tr>
    <td><img src="docs/media/screenshots/live-cameras.png" alt="Live cameras"><br><sub><b>Live cameras</b></sub></td>
    <td><img src="docs/media/screenshots/analytics.png" alt="Traffic analytics"><br><sub><b>Traffic analytics</b></sub></td>
  </tr>
  <tr>
    <td><img src="docs/media/screenshots/vehicle-tracking.png" alt="Vehicle tracking"><br><sub><b>Vehicle tracking and trajectory</b></sub></td>
    <td><img src="docs/media/screenshots/ocr-review.png" alt="OCR review"><br><sub><b>OCR review</b></sub></td>
  </tr>
  <tr>
    <td><img src="docs/media/screenshots/evidence.png" alt="Evidence search"><br><sub><b>Evidence search</b></sub></td>
    <td><img src="docs/media/screenshots/alerts.png" alt="Alerts"><br><sub><b>Alerts</b></sub></td>
  </tr>
  <tr>
    <td><img src="docs/media/screenshots/watchlist.png" alt="Watchlist"><br><sub><b>Watchlist</b></sub></td>
    <td><img src="docs/media/screenshots/calibration.png" alt="Calibration"><br><sub><b>Calibration and counting lines</b></sub></td>
  </tr>
  <tr>
    <td><img src="docs/media/screenshots/processing.png" alt="Processing queue"><br><sub><b>Processing queue</b></sub></td>
    <td><img src="docs/media/screenshots/video-analysis.png" alt="Video analysis"><br><sub><b>Video analysis</b></sub></td>
  </tr>
  <tr>
    <td><img src="docs/media/screenshots/reports.png" alt="Reports"><br><sub><b>Reports</b></sub></td>
    <td><img src="docs/media/screenshots/camera-health.png" alt="Camera health"><br><sub><b>Camera health</b></sub></td>
  </tr>
  <tr>
    <td><img src="docs/media/screenshots/audit.png" alt="Access audit"><br><sub><b>Access audit</b></sub></td>
    <td><img src="docs/media/screenshots/retention.png" alt="Evidence retention"><br><sub><b>Evidence retention</b></sub></td>
  </tr>
</table>

## Architecture

```mermaid
flowchart LR
    U[Operator browser] --> V["Vercel<br/>React SPA (dist/)"]
    V -- "same-origin rewrites<br/>/api/* · /health · /ready" --> R["FastAPI API on Render<br/>ML_ENABLED=false"]
    R <--> N[("Neon PostgreSQL<br/>+ pgvector")]
    L["Local full backend<br/>YOLO · tracking · EasyOCR"] <--> N
```

```mermaid
flowchart LR
    P[Page component] --> A["src/api/*.js<br/>(cameras, ml, vehicles, alerts…)"]
    A --> C["client.js<br/>cookie session · X-Requested-With"]
    C -->|VITE_API_BASE_URL or same origin| B[(Backend REST API)]
    W["services/websocket.js"] -.-> B
```

Because Vercel proxies the API under the frontend's own domain, the session cookie is first-party (works in Safari and browsers that block third-party cookies). Video/ML processing runs on a local full backend that writes to the same database, so its results appear on the hosted site.

## Tech stack

| Concern | Choice |
| --- | --- |
| UI framework | React 19 with the React Compiler (Babel plugin) |
| Build | Vite 8 |
| Routing | React Router 7 |
| Maps | Leaflet + React Leaflet (OpenStreetMap tiles) |
| Charts | Recharts |
| Icons | lucide-react |
| Lint | oxlint |
| Hosting | Vercel (static build + rewrites); Dockerfile + nginx config for container hosting |

## Project structure

```text
frontend/
├── src/
│   ├── pages/         # one folder per route: Dashboard, CameraMap, LiveFeed, VideoAnalysis,
│   │                  # Processing, OcrReview, Evidence, Trajectory, Analytics, Calibration,
│   │                  # Watchlist, Alerts, Reports, Cameras, Audit, Retention, Chat
│   ├── components/    # AuthGate, Sidebar, Topbar, StatCard, StreamPreview, …
│   ├── api/           # REST client and per-domain API modules
│   ├── services/      # websocket and mock API helpers
│   ├── config/, data/ # demo camera config and static fallback data
│   └── App.jsx        # routes
├── scripts/           # Node utility tests and check-release.ps1
├── docs/              # OCR review notes, production notes, README media
├── deploy/nginx.conf  # container serving config
├── Dockerfile
└── vercel.json        # build command and API rewrites
```

### Routes

| Route | Use |
| --- | --- |
| `/` | Overview |
| `/live`, `/video` | Camera/demo viewing and upload analysis |
| `/camera-map` | Grouped cameras, saved areas, previews and GeoJSON |
| `/calibration` | Opt-in road regions and finite counting lines |
| `/ocr-review` | Human corrections, original evidence and audit history |
| `/evidence` | Filtered evidence and exact reviewed-plate sightings |
| `/processing` | Queue, stages, metrics, cancel/retry and retained-input removal |
| `/watchlist`, `/alerts` | Plate watchlist and reviewed alert workflow |
| `/reports` | Filtered detection reports and CSV |
| `/audit`, `/retention` | Administrator access audit and preview-first cleanup |
| `/vehicles`, `/analytics`, `/cameras`, `/chat` | Tracking, analytics, camera configuration and query pages |

## Local development

```powershell
npm ci
npm run dev -- --host 127.0.0.1 --port 5173
```

Run the [backend](https://github.com/Harsh28-raj/ml_module) at `http://127.0.0.1:8000` and sign in with a configured local account.

| Variable | Meaning |
| --- | --- |
| `VITE_API_BASE_URL` | Backend base URL. Empty = same-origin requests (Vercel rewrites, container/nginx proxy). |

Never put server secrets in frontend environment variables — everything prefixed `VITE_` ships to the browser.

Other scripts: `npm run build` (production build to `dist/`), `npm run preview`, `npm run lint`.

## Deployment

**Vercel (current hosting).** `vercel.json` builds with an empty `VITE_API_BASE_URL` and rewrites `/api/*`, `/health` and `/ready` to the Render backend (`https://traffic-monitor-api-gkbj.onrender.com`); all other paths fall back to `index.html` for client-side routing. If the Render URL changes, update the rewrites. Add the Vercel URL to the backend's `CORS_ORIGINS`.

**Containers.** `Dockerfile` + `deploy/nginx.conf` serve the static build with SPA fallback; build with `VITE_API_BASE_URL` set to the backend URL, or put a reverse proxy for `/api` in front.

The full backend + database setup (Render blueprint, Neon, accounts, smoke test) is in the backend's [docs/RENDER.md](https://github.com/Harsh28-raj/ml_module/blob/main/docs/RENDER.md).

## Checks

```powershell
powershell -File scripts/check-release.ps1
```

Runs the Node utility tests (`scripts/*.test.js`), lint and a production build. Browser verification scripts live in the backend's `scripts/` directory and drive the running stack with Playwright.

README media (screenshots, GIF, video) are regenerated from the live site with the backend's `scripts/capture_readme_media.py` (credentials via `CAPTURE_USERNAME` / `CAPTURE_PASSWORD` environment variables only).

## Honest limitations

- **Demo data on the hosted site.** Records are seeded demo data; plate images are synthetic and labelled *DEMO*.
- **ML runs only locally.** The hosted API is API-only (`ML_ENABLED=false`); Video Analysis explains this and processing needs a local full backend.
- **No field-validated accuracy.** OCR, identity matching and count accuracy have not been measured on representative real-camera data; a model score is not measured accuracy, and uncertain OCR stays marked for review.
- **Configured status ≠ live health.** Camera status on the map is configured metadata, not a continuous health test. Stream and OCR quality depend on the actual inputs.
- **Map tiles need internet** and keep OpenStreetMap attribution. Reference calibration images stay in the browser.
- **Cold starts.** The free API sleeps after ~15 idle minutes.

More detail: [docs/OCR_REVIEW.md](docs/OCR_REVIEW.md), [docs/PRODUCTION.md](docs/PRODUCTION.md) and the backend [ROADMAP](https://github.com/Harsh28-raj/ml_module/blob/main/docs/ROADMAP.md) / [PROJECT_PROGRESS](https://github.com/Harsh28-raj/ml_module/blob/main/docs/PROJECT_PROGRESS.md).

No third-party repository code from OSIRIS or WorldMonitor has been imported.

---

<div align="center">
<sub>Frontend: <a href="https://github.com/Harsh28-raj/traffic-monitor-frontend">Harsh28-raj/traffic-monitor-frontend</a> · Backend: <a href="https://github.com/Harsh28-raj/ml_module">Harsh28-raj/ml_module</a></sub>
</div>
