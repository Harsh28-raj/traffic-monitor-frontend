# Multi-camera traffic monitoring frontend

React/Vite interface for the companion FastAPI backend. Changes stay local; no
push or publication has been performed. The shared status checklist is
[backend/docs/PROJECT_PROGRESS.md](../backend/docs/PROJECT_PROGRESS.md).

## Local development

```powershell
npm ci
npm run dev -- --host 127.0.0.1 --port 5173
```

Run the backend at `http://127.0.0.1:8000` and sign in with a configured local
account. `VITE_API_BASE_URL` selects the backend; an empty value uses same-origin
requests for the provided container/proxy setup. Never put server secrets in
frontend environment variables.

## Pages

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
| `/vehicles`, `/analytics`, `/cameras`, `/chat` | Existing tracking/analytics/configuration/query pages |

Map tiles require internet and retain OpenStreetMap attribution. Stream and OCR
quality depend on actual inputs. Configured status is not a live health test.
Uncertain OCR stays marked for review; a model score is not measured accuracy.
Reference calibration images stay in the browser. No third-party repository code
from OSIRIS or WorldMonitor has been imported.

## Checks

```powershell
powershell -File scripts/check-release.ps1
```

This runs Node utility tests, lint and a production build. Browser verification
scripts live in the backend's `scripts/` directory and use Playwright against the
running local stack. Hosted CI files are prepared locally but not pushed or run
remotely. [docs/OCR_REVIEW.md](docs/OCR_REVIEW.md) explains review behavior.
