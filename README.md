# Doctor Tracker — Backend

REST API for the Doctor Tracker admin portal, built with **Node.js + Express + TypeScript + MongoDB (Mongoose)** and JWT authentication. This repository contains only the backend; the Next.js frontend lives in [doctor-tracker-frontend](https://github.com/mdmunjurul360/doctor-tracker-frontend).

## Features

- Secure admin login (bcrypt-hashed passwords, JWT); every route except `GET /api/health` and `POST /api/auth/login` requires `Authorization: Bearer <token>`
- Doctor CRUD with server-side search, specialization/hospital/date filters, pagination and patient counts
- Patient CRUD, including patients listed under a specific doctor, with condition/gender/doctor/date filters and pagination
- Dashboard statistics from MongoDB aggregation pipelines: totals, patients per doctor, condition and specialization breakdowns, 30-day trend, recent patients
- Zod input validation, consistent `{ success: false, message }` errors, and purpose-built MongoDB indexes for the exact query patterns

## Demo credentials

| Field | Value |
| --- | --- |
| Email | `admin@doctortracker.local` |
| Password | `Admin@123` |

## Setup (local)

Prerequisites: Node.js 18+ and npm. No MongoDB installation is required for the local demo.

```bash
npm install
npm run dev        # http://localhost:5000 (tsx watch)
```

Copy `.env.example` to `.env` to override defaults. If `MONGODB_URI` is empty, a real MongoDB starts in memory (`mongodb-memory-server`) and seeds 12 demo doctors and 64 demo patients; that data resets when the server restarts, so use MongoDB Atlas for production.

### Environment variables

| Variable | Purpose |
| --- | --- |
| `PORT` | Server port (default `5000`; Render sets this automatically) |
| `MONGODB_URI` | MongoDB Atlas connection string (empty = in-memory demo database) |
| `JWT_SECRET` | Secret used to sign JWTs — set a strong random value in production |
| `JWT_EXPIRES_IN` | Token lifetime (default `7d`) |
| `CLIENT_URL` | Allowed CORS origin(s), comma-separated — set to the deployed frontend URL |
| `ADMIN_NAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Seeded admin account |
| `SEED_DEMO_DATA` | Seed demo doctors/patients when the database is empty (`true`/`false`) |

## Deployment (Render)

Create a free Web Service from this repository (root directory: repository root) with:

- Build command: `npm install && npm run build`
- Start command: `npm start`

Set `MONGODB_URI` (Atlas), a strong `JWT_SECRET`, the admin credentials, and `CLIENT_URL` to the deployed Vercel frontend URL. Health check: `GET /api/health`.

## System architecture

```text
Next.js frontend ──► Express REST API (this repo) ──► MongoDB (Atlas)
                        JWT auth · Zod validation · Mongoose indexes/aggregation
```

Source layout (`src/`): `config/` (env, database), `models/` (User, Doctor, Patient with indexes), `middleware/` (JWT auth), `controllers/` (auth, doctors, patients, dashboard), `routes/`, `seed/` (admin + demo data), `utils/` (errors, pagination, date ranges).

### API summary

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Health check |
| POST | `/api/auth/login` | Admin login → JWT |
| GET | `/api/auth/me` | Current admin |
| GET | `/api/dashboard/stats` | Totals, breakdowns, 30-day trend, recent patients |
| GET | `/api/doctors?search&specialization&hospital&from&to&page&limit&sort&order` | Doctor list + patient counts |
| GET | `/api/doctors/filters` | Distinct specializations & hospitals |
| POST/PUT/DELETE | `/api/doctors[/:id]` | Create / edit / delete doctor (delete also removes their patients) |
| GET | `/api/doctors/:id/patients` | Patients of one doctor (search/filter/paginate) |
| GET | `/api/patients?search&condition&gender&doctor&from&to&page&limit` | All patients |
| POST/PUT/DELETE | `/api/patients[/:id]` | Create (under a doctor) / edit / delete patient |

## Technical decisions

### 1. Server-side search, filtering and pagination with purpose-built indexes

Instead of returning whole collections, every list endpoint accepts search, filter, date-range, sort and pagination parameters and lets MongoDB do the work. Schemas declare indexes matching the query patterns (for example `Patient { doctor: 1, createdAt: -1 }`, `{ condition: 1, createdAt: -1 }`, `Doctor { specialization: 1, createdAt: -1 }`, plus text indexes), queries use `.lean()` to skip Mongoose document overhead, and doctor patient-counts come from a single `$group` aggregation instead of one query per doctor (no N+1). The dashboard runs its count/aggregation pipelines in one `Promise.all`, including a `$dateToString` grouping for the 30-day trend with zero-filled missing days.

### 2. Separate Express API with JWT auth, deployable independently

The API is a standalone service: authorization lives in one `requireAuth` middleware, the frontend deploys separately on Vercel while this backend runs on Render, and the same API could serve a future mobile app. For zero-setup local review the server can fall back to an in-memory MongoDB with seeded demo data, while production uses a real Atlas cluster via `MONGODB_URI` — the same code path either way.
