# DEVLOG — CI/CD Setup & Verification

## 2026-12-26 — GitHub Actions CI Verification

- **Repository**: `https://github.com/Himanshusk1/ai-costpilot`
- **Branch**: `main`
- **Workflow**: `.github/workflows/ci.yml` (`ubuntu-latest`, Node.js 22 LTS, npm cache)
- **Steps executed**:
  1. `npm ci`
  2. `npm run lint` (ESLint)
  3. `npm run typecheck` (`tsc --noEmit`)
  4. `npm run test` (Vitest — 5 files, 27 tests)
  5. `npm run build` (Next.js production build with safe CI env vars: `NEXT_PUBLIC_APP_URL=http://localhost:3000`, `AI_INTAKE_ENABLED=false`)
- **Initial remote run (`95cbead`)**: Passed (`conclusion: success`) — Run ID `51978491664`.
- **Issues resolved during earlier development prior to publishing**:
  - Fixed React 19 ESLint `react-hooks/set-state-in-effect` errors using `useSyncExternalStore` / `queueMicrotask`.
  - Fixed SSRF scheme check in `src/lib/ssrf-guard.ts` to reject explicit non-HTTP(S) schemes like `file://`.
  - Moved `getSampleFootprintReport()` to browser-safe `src/lib/discovery-sample.ts` to keep `dns/promises` and `net` server-only.
- **Docs updated**: Added GitHub Actions CI status badge to `README.md`, added `tests/discovery-security.test.ts` table to `TESTS.md`, and created this `DEVLOG.md`.
- **Production safety**: Live Ubuntu VPS service (`llm-cost-optimizer` on PM2 + Nginx) was not modified or restarted.
