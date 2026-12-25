# Student Assignment & Task Management System

Full-stack **MERN** mini-project (React + Vite, Node.js + Express, MongoDB + Mongoose) for the AWP course.
Faculty create assignments, students submit work, faculty grade it and give feedback.

## 1. Features
- **Authentication:** register (students), login, logout, JWT sessions, bcrypt password hashing, role-based access (`student`, `faculty`). Faculty accounts are created by seeding or by an existing faculty member (*Add faculty* page).
- **Assignments (CRUD):** create, view, edit, delete; draft/published visibility; due date and max marks.
- **Submissions:** text and/or file (PDF, DOC, DOCX, ZIP, max 5 MB); one submission per student per assignment (DB unique index); resubmit allowed until graded; late submissions flagged.
- **Grading:** marks (validated 0..max) and feedback; students see results.
- **Dashboards:** student (total/pending/submitted/graded/overdue, deadlines, results, average %); faculty (counts, to-grade, progress bars per assignment).
- **Search, filter, sort, pagination** on assignments.
- **In-app notifications** (new assignment, submission, grade), **activity/audit log**, **CSV export** of results, **dark/light mode**.
- **Error pages:** 404, 403, 500 (React error boundary). *CSRF page: not applicable* — the API uses a Bearer token header, not cookies, so CSRF does not apply.
- Responsive (mobile, tablet, desktop) Bootstrap 5 UI with labels, skip link, keyboard-friendly controls, ARIA alerts.

## 2. Technology stack
React 18, Vite, React Router 6, Bootstrap 5 · Node.js, Express 4, Mongoose 8 · MongoDB · Jest + Supertest.

Third-party packages (server): `express`, `mongoose`, `bcryptjs` (hash passwords), `jsonwebtoken` (JWT), `cors`, `helmet` (secure headers), `express-rate-limit` (login brute-force protection), `multer` (file upload), `dotenv` (env variables). Client: `react`, `react-dom`, `react-router-dom`, `bootstrap`. Dev: `vite`, `@vitejs/plugin-react`, `jest`, `supertest`.

## 3. Requirements (Windows)
1. **Node.js LTS** (v18+) — https://nodejs.org
2. **MongoDB Community Server** running locally (default `mongodb://127.0.0.1:27017`) — or a free **MongoDB Atlas** cluster (put its connection string in `server/.env` as `MONGO_URI`).

## 4. Quick start
```bat
setup.bat      :: creates server\.env (random JWT secret), installs packages, loads demo data
run.bat        :: starts API (port 5000) and web app (port 5173)
```
Open http://localhost:5173.

### Manual setup (PowerShell / Command Prompt)
```bat
cd server
copy .env.example .env
:: edit .env: set JWT_SECRET to a long random string (and MONGO_URI if using Atlas)
npm install
npm run seed
npm run dev

:: new terminal
cd client
npm install
npm run dev
```
To run everything from one port: `cd client && npm run build`, then `cd ../server && npm start` and open http://localhost:5000 (Express serves `client/dist`).

## 5. Demo accounts (development only — change or remove before production)
| Role | Email | Password |
|---|---|---|
| Faculty | faculty@example.com | Faculty@123 |
| Faculty | faculty2@example.com | Faculty@123 |
| Student | student1@example.com … student6@example.com | Student@123 |

Re-seed (wipes data): `cd server && npm run seed -- --force`.

## 6. Folder structure
```
assignment-manager/
├─ setup.bat, run.bat           Windows helper scripts
├─ docs/                        Postman collection
├─ server/
│  ├─ server.js                 Starts server, connects DB
│  ├─ app.js                    Express app, middleware, route mounting
│  ├─ seed.js                   Demo data loader
│  ├─ config/                   db.js (Mongoose), upload.js (Multer rules)
│  ├─ models/                   User, Assignment, Submission, Notification, AuditLog
│  ├─ routes/                   auth.js, assignments.js, submissions.js, misc.js (dashboard, notifications, audit)
│  ├─ middleware/               auth.js (JWT + roles), errorHandler.js
│  ├─ utils/                    csv, status/paging helpers, audit+notify, HttpError, asyncHandler
│  ├─ uploads/                  Uploaded files (random names)
│  └─ tests/                    utils.test.js, api.test.js
└─ client/
   ├─ vite.config.js            Dev server + /api proxy
   └─ src/
      ├─ main.jsx, App.jsx      Entry and routes
      ├─ api.js                 fetch wrapper (token, errors, downloads)
      ├─ AuthContext.jsx, ThemeContext.jsx
      ├─ components/            Layout, ErrorBoundary, Bits (badges, alerts, pagination, stat cards)
      └─ pages/                 Login, Register, Dashboard, Assignments, AssignmentForm, AssignmentDetail, Notifications, AuditLog, AddFaculty, ErrorPages
```
Note: to keep the code small, request handlers live directly in `routes/` (the controller layer is merged into routes).

## 7. Data model
```mermaid
erDiagram
  USER ||--o{ ASSIGNMENT : creates
  USER ||--o{ SUBMISSION : submits
  ASSIGNMENT ||--o{ SUBMISSION : receives
  USER ||--o{ NOTIFICATION : gets
  USER ||--o{ AUDITLOG : performs
  USER { string name string email string password string role }
  ASSIGNMENT { string title string subject string description date dueDate number maxMarks string status }
  SUBMISSION { string text object file date submittedAt bool isLate number marks string feedback }
```
Unique index `{assignment, student}` on Submission prevents duplicates.

```mermaid
flowchart LR
  A[React UI] -->|fetch + JWT| B[Express routes]
  B --> C[auth middleware: token + role]
  C --> D[Mongoose models]
  D --> E[(MongoDB)]
```

## 8. Roles and permissions
| Action | Student | Faculty |
|---|---|---|
| Register publicly | ✔ (always student) | – |
| View published assignments | ✔ | own assignments (incl. drafts) |
| Create / edit / delete assignment | ✘ | ✔ (own only) |
| Submit / resubmit (until graded) | ✔ | ✘ |
| View all submissions, grade, export CSV | ✘ | ✔ (own assignments) |
| Download a submitted file | own file only | files of own assignments |
| Activity log, add faculty | ✘ | ✔ |

## 9. REST API
Base URL `http://localhost:5000`. All endpoints except register/login/health need `Authorization: Bearer <token>`. Errors use `{ "message": "...", "details": [...] }`. Status codes: 400 validation, 401 not logged in/bad credentials, 403 wrong role/owner, 404 not found, 409 duplicate, 429 too many login attempts, 500 server error.

| Method & path | Role | Purpose |
|---|---|---|
| POST `/api/auth/register` | public | Body `name, email, password` → `201 {token, user}` |
| POST `/api/auth/login` | public | Body `email, password` → `{token, user}` |
| GET `/api/auth/me` | any | Current user |
| POST `/api/auth/faculty` | faculty | Create faculty account |
| GET `/api/assignments?q&status&sort=due\|newest&page&limit` | any | List (students: `pending\|submitted\|graded\|overdue`; faculty: `draft\|published`) |
| POST `/api/assignments` | faculty | Body `title, subject, description, dueDate, maxMarks, status` |
| GET `/api/assignments/:id` | any | Details (students also get `mySubmission`, `myStatus`) |
| PUT `/api/assignments/:id` | owner faculty | Update |
| DELETE `/api/assignments/:id` | owner faculty | Delete + submissions + files |
| POST `/api/assignments/:id/submission` | student | `multipart/form-data`: `text`, `file` |
| GET `/api/assignments/:id/submissions` | owner faculty | Submissions + not-yet-submitted students |
| GET `/api/assignments/:id/submissions/export` | owner faculty | CSV download |
| PUT `/api/submissions/:id/grade` | owner faculty | Body `marks, feedback` |
| GET `/api/submissions/:id/file` | owner student / owner faculty | Download file |
| GET `/api/dashboard` | any | Role-specific statistics |
| GET `/api/notifications`, PUT `/api/notifications/read-all`, PUT `/api/notifications/:id/read` | any | In-app notifications |
| GET `/api/audit?page` | faculty | Activity log |
| GET `/api/health` | public | Health check |

**Example — login**
```http
POST /api/auth/login
{ "email": "student1@example.com", "password": "Student@123" }
→ 200 { "token": "eyJ...", "user": { "id": "...", "name": "Aarav Patil", "email": "student1@example.com", "role": "student" } }
→ 401 { "message": "Invalid email or password" }
```
**Example — create assignment (faculty)**
```http
POST /api/assignments
{ "title": "REST API", "subject": "Node.js", "description": "Build a CRUD API.", "dueDate": "2030-01-01T10:00:00Z", "maxMarks": 25 }
→ 201 { "assignment": { "_id": "...", "title": "REST API", ... } }
→ 400 { "message": "Title must be 3-120 characters. Due date must be in the future", "details": ["...", "..."] }
```
**Example — grade**
```http
PUT /api/submissions/<id>/grade
{ "marks": 17, "feedback": "Well done" }
→ 200 { "submission": { "_id": "...", "marks": 17, "feedback": "Well done", "gradedAt": "..." } }
→ 400 { "message": "Marks must be a number from 0 to 20" }
```
**Postman:** import `docs/Assignment-Manager.postman_collection.json`. Run *Login as faculty* and *Login as student* first (they store tokens in collection variables), then the other requests. Includes error-case requests.

## 10. Security decisions
- Passwords hashed with bcrypt; never returned by the API (`select: false`).
- JWT secret comes from `.env` (setup.bat generates a random one); server refuses to start with the placeholder.
- Role is never read from public registration input. Ownership checked on every faculty action (403 for other faculty's data).
- Input validated on server (lengths, ranges, dates, password strength); Mongoose enforces schemas; search text is regex-escaped (no ReDoS/NoSQL operator injection from the query box).
- Uploads: extension allow-list, size limit, random stored names, files served only through an authenticated endpoint with owner checks.
- `helmet`, CORS limited to `CLIENT_URL`, JSON body limit, login/register rate limit, internal errors hidden from users.
- CSV export neutralises spreadsheet formula injection.
- Token is kept in `localStorage` (simple, fine for a college project). For production prefer httpOnly cookies plus CSRF protection.
- Uploaded files are not virus-scanned. Add scanning before production use.

## 11. Testing
```bat
cd server
npm test                  :: all tests (needs MongoDB running locally)
npx jest tests/utils.test.js    :: unit tests only, no database needed
```
`api.test.js` uses a separate database `assignment_manager_test` (override with `TEST_MONGO_URI`) and drops it afterwards. See `VERIFICATION.md` for what has actually been verified.

## 12. Backup and restore (MongoDB Database Tools)
```bat
mongodump --db assignment_manager --out backup
mongorestore --db assignment_manager --drop backup\assignment_manager
```
Also copy `server\uploads\` (uploaded files are stored on disk, not in MongoDB).

## 13. Troubleshooting
| Problem | Fix |
|---|---|
| `Could not connect to MongoDB` | Start the MongoDB service (`net start MongoDB`) or fix `MONGO_URI` (Atlas: allow your IP in Network Access). |
| `JWT_SECRET is missing or still the placeholder` | Run `setup.bat` or put a long random value in `server\.env`. |
| `'node' is not recognized` | Install Node.js LTS, reopen the terminal. |
| `npm install` fails | Check internet/proxy, delete `node_modules` and retry. |
| Port 5000/5173 already in use | Change `PORT` in `.env`; for the client edit `vite.config.js` (and the proxy target). |
| Login page says *Cannot reach the server* | Backend not running — start it with `npm run dev` in `server`. |
| Upload rejected | Only PDF/DOC/DOCX/ZIP up to `MAX_FILE_MB` (default 5). |
| Seed says database already has data | `npm run seed -- --force` (wipes data). |
| Blank page after `npm run build` | Make sure you open http://localhost:5000 (not 5173) when serving the build. |

## 14. Completed-feature checklist
- [x] React frontend · [x] MongoDB connection · [x] Student/faculty register & login · [x] Role-based pages and API
- [x] Assignment CRUD · [x] Assignment details · [x] Submissions (text/file) · [x] Grading and feedback
- [x] Dashboards · [x] Validation and error handling · [x] Responsive design · [x] Docs
- [x] Extras: search/filter/sort/pagination, notifications, activity log, CSV export, dark mode, Postman collection

## 15. Possible future improvements
Super-admin panel, email notifications, Excel import/export, deadline reminders, plagiarism check, httpOnly-cookie auth, Docker/deployment files, frontend tests (Vitest).

## 16. AWP syllabus mapping
| Unit | Where in the project |
|---|---|
| I HTML/CSS | Semantic HTML, forms, tables, Bootstrap Grid/Flexbox, responsive layout, `styles.css` |
| II JavaScript/AJAX | `client/src/api.js` (fetch, async/await, JSON, error handling), array methods in pages |
| III React | Components, props, `useState`, `useEffect`, Context, React Router, error boundary |
| IV MongoDB | `server/models/*` (Mongoose schemas, indexes, references), CRUD, aggregation in `assignments.js` and `misc.js` |
| V Node/Express | `server/app.js`, routes, middleware (`auth.js`, `errorHandler.js`), REST API, JWT |

## 17. Viva questions and short answers
1. **What is MERN?** MongoDB (database), Express (backend framework), React (frontend), Node.js (runtime).
2. **How does login work?** Server checks the bcrypt-hashed password, returns a JWT; React stores it and sends it in the `Authorization` header; `protect` middleware verifies it.
3. **Why hash passwords?** So a database leak does not reveal real passwords. bcrypt adds a salt and is slow on purpose.
4. **How is role-based access done?** `authorize('faculty')` middleware on the server (real security) and role checks in React (user experience only).
5. **What is middleware?** A function `(req, res, next)` that runs before the route handler, e.g. auth, error handling.
6. **How do you stop duplicate submissions?** Unique compound index `{assignment, student}` plus update-instead-of-insert logic.
7. **How are files uploaded safely?** Multer with extension allow-list, size limit, random file names, and an authenticated download route.
8. **Why separate `client` and `server`?** Different responsibilities; Vite proxies `/api` to Express during development.
9. **What are `useState` and `useEffect`?** `useState` keeps component data; `useEffect` runs side effects such as fetching data.
10. **Embedding vs referencing in MongoDB?** Submissions reference assignment and student by ObjectId because they grow independently and are queried separately.
11. **What does `populate` do?** Replaces a referenced ObjectId with the actual document (like a join).
12. **What is CORS?** Browser rule restricting cross-origin requests; the server allows only `CLIENT_URL`.
13. **Why `async/await`?** Cleaner handling of asynchronous DB/network calls than nested callbacks.
14. **How is marks validation done?** Server checks `0 ≤ marks ≤ assignment.maxMarks`; the form also limits the input.
