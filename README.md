# Student Management Portal

React (Vite) + Express + Supabase. Complete (Phases 1 to 4).

## Local setup
1. Create a Supabase project and run `database/schema.sql` in the SQL Editor.
2. `cp .env.example .env` and fill in the values (one root `.env` serves server and client).
3. `npm run install:all`
4. `npm --prefix server run check:db`
5. Create an admin: add ADMIN_EMAIL and ADMIN_PASSWORD to `.env`, run `npm --prefix server run create-admin`, then delete those lines.
6. `npm run dev:server` and `npm run dev:client` (two terminals) > http://localhost:5173

## Tests
- `npm test` runs unit tests (validation, file checks, CSV safety).
- `npm run test:security` checks a running server refuses unauthorised access.

## Deploy
See `DEPLOY.md`.

## API summary
| Method | Path | Access |
|---|---|---|
| POST | /api/auth/register | public |
| GET | /api/auth/me | signed in |
| GET, PATCH | /api/students/me | student |
| GET | /api/admin/stats | admin |
| GET | /api/admin/students, /students/:id, /students/export | admin |
| PATCH, DELETE | /api/admin/students/:id | admin |
