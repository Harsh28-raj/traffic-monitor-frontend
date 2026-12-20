# Production readiness and integration

This document contains historical observations. For the current feature checklist
and validation limits, see `backend/docs/PROJECT_PROGRESS.md`; for local release
checks, run `powershell -File scripts/check-release.ps1`. The build check uses a
temporary directory and does not replace the existing `dist` directory.

Sign-in and viewer/operator/admin permissions are now enforced by the backend. Camera configuration and authenticated live preview are available for explicitly allowed hosts. Job polling resumes after page reload. See the backend docs/HARDENING.md for validation and operational limits. This remains a single-server application. The following points describe the current implementation and work needed before a production release.

## Data flow and known gaps

The frontend sends REST requests through `src/api/client.js`; video upload uses multipart form data and polls job status. Several screens use the backend, but the live-feed video grid plays four local demo clips, and the mock WebSocket helper generates simulated events. The chat page implements basic plate-search parsing. The reports page uses the implemented `/api/v1/vehicles/{id}/history` endpoint and surfaces failures. Validate this against the deployed database.

The video API helper processes all frames by default. Review per-call settings and clearly communicate processed coverage. Browser-bundled clips increase download size; use a suitable media delivery strategy and an actual streaming integration for live cameras.

## Release checklist

- Add authentication and authorization with the backend; do not place credentials or secrets in `VITE_` variables. Protect plate, camera and trajectory data according to applicable requirements.
- Configure an HTTPS API origin and narrowly scoped backend CORS. Replace the hard-coded HTTP fallback through explicit environment configuration. Verify errors and loading states for each route.
- Build with `npm ci` and `npm run build`; run `npm run lint`, integration checks against the intended backend and manual checks on representative desktop and mobile browsers. There is currently no automated frontend test script.
- Host `dist/` behind HTTPS with an SPA fallback to `index.html`, suitable cache policies, security headers, and monitoring. Test deep links and refreshes. Do not use Vite preview as the production server.
- Validate the complete upload, polling, tracking, analytics, alerts and report workflows against representative data. Measure and communicate recognition accuracy and uncertainty; plate readings can be wrong.

After dependency updates on 6 December 2026, npm audit reported zero known vulnerabilities. Rerun the audit before release. The production build also warns about a JavaScript chunk larger than 500 kB, and lint reports existing warnings.
