# Internship Portal

A production-ready full-stack internship portal built with Node.js, Express and SQLite.
Students can browse internships and apply. Admins can manage internships and view applications.

## Features

- Browse internships with pagination
- Secure application form with server-side validation
- Admin panel (protected by admin key): add and delete internships, view applications
- Automated API tests (Jest + Supertest)

## Tech stack

- Backend: Node.js, Express
- Database: SQLite (better-sqlite3)
- Frontend: HTML, CSS, vanilla JavaScript
- Security: helmet, express-rate-limit
- Testing: Jest, Supertest

## Setup

    npm install
    copy .env.example .env
    npm start
    npm test

Edit `.env` and set your own `ADMIN_KEY`.
App runs at http://localhost:3000 and admin page at http://localhost:3000/admin.html

## Environment variables

- PORT - server port (default 3000)
- DB_FILE - SQLite database file
- ADMIN_KEY - secret key for admin routes

## API endpoints

- GET /api/internships?page=1&limit=5 - list internships (public)
- GET /api/internships/:id - single internship (public)
- POST /api/internships - add internship (admin)
- DELETE /api/internships/:id - delete internship (admin)
- POST /api/applications - submit application (public)
- GET /api/applications - list applications (admin)

Admin routes need the header `x-admin-key`.

## Engineering decisions

- **Express:** minimal, widely used, easy to test and extend.
- **SQLite:** zero-setup persistent storage, ideal for a small portal. The data layer is isolated in `db.js`, so it can be swapped for PostgreSQL later.
- **Parameterized queries:** every SQL query uses placeholders, which prevents SQL injection.
- **Server-side validation:** client checks are only for UX. The server validates type, length and format of every input.
- **Foreign key with cascade delete:** applications always belong to a real internship, and no orphan rows remain.
- **helmet:** sets secure HTTP headers.
- **Rate limiting:** general API limit plus a stricter limit on the application form to stop spam.
- **10kb body limit:** protects against oversized payloads.
- **Admin key with timing-safe comparison:** simple access control for admin routes, and the key lives in `.env`, not in code.
- **textContent instead of innerHTML:** prevents XSS in the frontend.
- **Centralized error handler:** clients get clean JSON errors, and stack traces are never exposed.
- **Pagination:** keeps list responses small and fast.
- **Tests:** cover valid input, invalid input, auth, 404 and SQL injection cases.

## Limitations and future work

- Admin key is a simple approach. A real deployment should use proper login with hashed passwords and sessions.
- Add email notifications on new applications.
- Move to PostgreSQL for multi-user production load.