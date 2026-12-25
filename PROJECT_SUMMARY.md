# Project Summary — Student Assignment & Task Management System

**Purpose:** Faculty publish assignments, students submit work online, faculty grade and give feedback.
**Stack:** React 18 + Vite + Bootstrap 5 · Node.js + Express · MongoDB + Mongoose · JWT auth · Jest/Supertest.

**Roles:** Student (register, view, submit, see marks) · Faculty (assignment CRUD, grading, CSV export, activity log, add faculty).

**Main features:** auth + role-based access, assignment CRUD, text/file submissions, grading with feedback, dashboards, search/filter/sort/pagination, notifications, audit log, CSV export, dark mode, 404/403/500 pages, Postman collection.

**Important notes**
- Needs Node.js LTS and a running MongoDB (local or Atlas).
- Demo credentials are for development only (see README §5).
- Uploaded files live in `server/uploads/` (back them up with the database).
- Email notifications, deployment files and Docker were not requested and are not included.

**Quick start (Windows):** `setup.bat` → `run.bat` → open http://localhost:5173
Faculty: `faculty@example.com / Faculty@123` · Student: `student1@example.com / Student@123`

Full documentation: `README.md` · Test status: `VERIFICATION.md`
