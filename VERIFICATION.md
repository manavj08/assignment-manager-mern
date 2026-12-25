# Verification Report

Verified in the build sandbox (Linux, Node v22) on 25 Oct 2026. **No MongoDB server was available in the sandbox**, so anything needing a database was NOT run.

## Verified
| Check | Result |
|---|---|
| Server and client dependencies install (`npm install`, 0 vulnerabilities reported) | Passed |
| All server files pass `node --check` (syntax) | Passed |
| Unit tests `server/tests/utils.test.js` (status logic, CSV escaping/formula injection, paging, regex escape) | 8/8 passed |
| React client production build (`npm run build`, 41 modules) | Passed |
| Express app loads; `GET /api/health` returns 200 | Passed |
| Unauthenticated request to a protected API route returns 401 | Passed |
| Server start with unreachable MongoDB prints a clear error and exits | Passed |
| Postman collection is valid JSON (27 requests) | Passed |

## NOT verified (needs MongoDB)
- `server/tests/api.test.js` (27 integration tests: auth, roles, CRUD, uploads, grading, CSV, dashboard, audit). Executed once in the sandbox: all 27 failed because no MongoDB was reachable, which says nothing about the code. They have not passed yet.
- `npm run seed`, `setup.bat`, `run.bat` (Windows scripts; not run on Windows).
- Browser behaviour of the React UI (no manual click-through, no screenshots), file upload/download in a real browser, and the ZIP being opened on Windows.
- Django checks/migrations: not applicable (this is a Node project).
- Frontend (Vitest) tests were not written.

## How to verify on your PC
1. Start MongoDB, then `setup.bat`.
2. `cd server && npm test` → expect 35 tests (8 unit + 27 integration) to pass. If any fail, send me the output.
3. `run.bat`, then log in with the demo accounts and walk through: faculty creates assignment → student submits (try a `.exe` and a 10 MB file) → faculty grades → student sees marks → faculty exports CSV → toggle dark mode → open `/random` (404) and, as student, `/audit` (403 page).

## Known limitations
- Student status filtering paginates in memory (fine for a class, not for tens of thousands of assignments).
- Token stored in localStorage; uploads are not virus-scanned.
- No automatic cleanup of orphaned files if the server crashes mid-upload.
