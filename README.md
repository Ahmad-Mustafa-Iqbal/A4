# DeskFlow — Lab Assignment 4

DeskFlow is a multi-tenant support-ticket workspace built for **Lab Assignment 4 (Advanced Web Technologies)**.
It extends the Lab 3 Express/MongoDB/Redis/Kafka API with a production-style **Next.js 15 (App Router) + React 19 + TypeScript + Tailwind CSS 4 + TanStack Query 5** frontend.

The app demonstrates every rendering strategy in one codebase, httpOnly-cookie authentication through a Backend-for-Frontend (BFF), server-enforced role-based access, real-time updates across browsers with Server-Sent Events, optimistic updates with rollback, and a complete automated test suite.

---

## Quick Start (≤ 5 commands)

### Option A — Full stack with Docker Compose (1 command)

Requires Docker Desktop with the Compose plugin.

```bash
docker compose up --build -d
```

Open **http://localhost:3001**. The one-shot `seed` service populates a fresh database once; later restarts keep your data.

### Option B — Run locally without Docker for the frontend (4 commands)

Prerequisites: Node.js 22+, MongoDB, Redis and Kafka running locally (`docker compose up -d mongo redis kafka`).

```bash
# 1. Backend configuration
cp backend/.env.example backend/.env

# 2. Backend: install, seed demo tenants and start the API on :3000
cd backend && npm ci && npm run seed && npm start

# 3. Frontend configuration (new terminal)
cp frontend/.env.example frontend/.env.local

# 4. Frontend: install, build and start on :3001 (new terminal)
cd frontend && npm ci && npm run build && npm start
```

Open **http://localhost:3001**.

### Seeded accounts

All seeded users share the password **`Password123!`**.

| Workspace | Role | Email |
| --- | --- | --- |
| Acme | Admin | `admin@acme.com` |
| Acme | Agent | `agent1@acme.com` |
| Acme | Customer | `customer1@acme.com` |
| Globex (separate tenant) | Customer | `customer1@globex.com` |

New workspaces can also be created from `/register` (creates a tenant and its first admin).

---

## Architecture

```text
Browser (Next.js App Router, RSC + client islands, Tailwind, TanStack Query)
   │  same-origin fetch / EventSource / form Server Action
   ▼
Next.js server on :3001
   ├── middleware.ts ............ route protection from httpOnly access cookie
   ├── app/actions/tickets.ts ... Server Action → POST /api/v1/tickets
   ├── app/api/backend/[...path]  BFF proxy: injects Bearer token, refreshes once on 401
   ├── app/api/auth/* ............ login / register / refresh / logout / session
   ├── app/api/events ............ SSE bridge → server-side Socket.IO client
   └── RSC pages ................. /dashboard, /tickets/[id], /admin/users, /pricing ISR
   │  server-to-server HTTP + WebSocket
   ▼
Express 5 API on :3000 (backend/)
   ├── JWT access (15m) + rotating refresh tokens (7d, hashed, reuse detection)
   ├── MongoDB / Mongoose (tenant-scoped models, tenantPlugin)
   ├── Redis (login rate limiter, ticket list/stats caches)
   ├── Socket.IO (rooms per tenant; events published via Kafka)
   └── Kafka (ticket event log, DLQ support, optional consumer services)
```

### Frontend routes and rendering strategies

| Route | Strategy | Notes |
| --- | --- | --- |
| `/` | **SSG** (static) | Marketing landing page; no per-request data. |
| `/pricing` | **ISR**, `revalidate = 120` | Fetches public `GET /api/v1/plans` with `next: { revalidate: 120 }`; falls back to bundled plans if the API is unreachable during build. |
| `/login`, `/register` | **Static** shell + client forms | Zod field validation inline, server errors shown inline, accessible labels and `aria-invalid`. Signed-in users are redirected server-side. |
| `/dashboard` | **Dynamic SSR** | Protected; renders stats + 5 recent tickets on the server using the httpOnly cookie. A `LivePill` client island refreshes the RSC tree on live events. |
| `/tickets` | Protected dynamic shell + **client data fetching** | `TicketsClient` uses TanStack Query (`useTickets`) for filters, debounced search and pagination; New Ticket modal submits a Server Action. |
| `/tickets/[id]` | **Dynamic SSR** + client islands | Server-rendered detail; `loading.tsx` skeleton, scoped `error.tsx`, `notFound()` for missing/foreign tickets (404). Comments and optimistic status updates are client mutations. |
| `/admin/users` | **Dynamic SSR**, admin only | Role management; non-admin roles receive a rendered **403** page (middleware + server check + API RBAC). |
| `/forbidden` | Static | 403 panel reused by middleware rewrites and server guards. |

### Auth, token storage and BFF

- JWTs are **never stored in `localStorage` or readable by JavaScript**. Access and refresh tokens live only in `httpOnly`, `sameSite=lax` cookies (`df_access`, `df_refresh`) set by same-origin Route Handlers.
- The browser only talks to Next.js routes. `app/api/backend/[...path]/route.ts` validates the session, attaches `Authorization: Bearer <access>` server-side, and on a 401 calls the backend refresh endpoint once, rotates the cookies, and retries the original request.
- `middleware.ts` protects authenticated routes and role-gated routes; every server page and the backend repeat the check. The backend remains the source of truth (`authenticate`, `requireRole`, tenant scoping).
- Live updates use `/api/events` (SSE). The Next.js server opens a Socket.IO connection as the signed-in user and streams only `{ type, ticketId, at }` to the browser. The `LivePill` client island invalidates TanStack Query caches (`mode="queries"`) or debounces `router.refresh()` so stats/lists update without a page refresh.

### Multi-tenant isolation and role rules

- Every ticket, comment, user and audit record is scoped by `tenantId` through Mongoose plugins; cross-tenant reads return 404.
- Customers only see tickets they created; agents and admins see the shared workspace queue.
- Status workflow: `open → in_progress → resolved → closed`. Invalid jumps return `409 INVALID_STATUS_TRANSITION`; customers get 403 on status changes; the UI shows the change optimistically and **rolls back** with an inline alert when the API rejects it.
- Admins cannot change their own role (`400 CANNOT_CHANGE_OWN_ROLE`); non-admins get 403 on user management.
- Refresh tokens rotate on every use; reusing a rotated token revokes the whole active token family.
- Login rate limiting is per IP + email in Redis (default 5 attempts / 60 s; configurable via env).

---

## Environment variables

### `backend/.env` (see `backend/.env.example`)

| Variable | Default / example | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | API port. |
| `NODE_ENV` | `development` | Runtime mode. |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/deskflow` | MongoDB connection string. |
| `JWT_ACCESS_SECRET` | `deskflow_access_secret_change_in_prod` | Access-token signing secret — **must match `frontend`**. |
| `JWT_REFRESH_SECRET` | `deskflow_refresh_secret_change_in_prod` | Refresh-token signing secret. |
| `JWT_ACCESS_EXPIRES_IN` / `JWT_REFRESH_EXPIRES_IN` | `15m` / `7d` | Token lifetimes. |
| `REDIS_URL` | `redis://127.0.0.1:6379` | Redis for rate limiting and caching. |
| `KAFKA_BROKERS`, `KAFKA_CLIENT_ID`, topics | `127.0.0.1:9092`, … | Kafka event publishing. |
| `KAFKA_ENABLED` | `true` | Set `false` for lightweight/CI environments. |
| `CORS_ORIGINS` | `*` | Browser origins allowed to call the API directly. |
| `LOGIN_RATE_LIMIT_MAX` / `LOGIN_RATE_LIMIT_WINDOW_SECONDS` | `5` / `60` | Login rate-limit budget (raise locally for E2E/Newman). |

### `frontend/.env.local` (see `frontend/.env.example`)

| Variable | Default / example | Purpose |
| --- | --- | --- |
| `BACKEND_URL` | `http://127.0.0.1:3000` | Server-side base URL of the DeskFlow API (Docker Compose uses `http://backend:3000`). Never exposed to the browser. |
| `JWT_ACCESS_SECRET` | `deskflow_access_secret_change_in_prod` | Used by middleware/server code to verify the httpOnly access cookie; must equal the backend secret. |

Never commit `.env`, `.env.local`, or real secrets. Only `.env.example` files are tracked.

---

## Tests and verification

Run these from the indicated folders. All output below was produced by the final local runs; captured logs and screenshots live in `docs/evidence/` and `docs/screenshots/`.

### Frontend — Jest + React Testing Library

```bash
cd frontend
npm test           # 7 suites, 27 tests
npm run lint
npm run typecheck
npm run build
```

Coverage includes 7 suites / 27 tests: 2 component suites (status/priority badges and the ticket detail optimistic rollback), 2 form validation suites (login and registration), 1 data hook with a mocked API (`use-tickets`), role-based app-shell rendering (admin sees Users; agent and customer do not), and admin user-management role changes (own role disabled).

### Frontend — Playwright end-to-end

With backend on `:3000` and `frontend` running `npm start` on `:3001`:

```bash
cd frontend
npm run test:e2e   # 10 tests in Chrome
```

Specs:
- `e2e/auth.spec.ts` — wrong-password inline error, client validation, registration mismatch, signed-in redirect.
- `e2e/ticket-journey.spec.ts` — customer logs in, creates a ticket via the modal and sees it in the list; modal validation; search/filter/clear/pagination.
- `e2e/live-updates.spec.ts` — two independent browsers (agent + customer, same tenant): new ticket, status change and comment appear without refresh; Globex never receives Acme events.
- `e2e/optimistic-rollback.spec.ts` — invalid `open → closed` transition shows optimistically, is rejected with 409 and rolls back inline.

### Backend — Postman collection via Newman

With the backend running on `:3000` (seeded database):

```bash
cd backend
npm run test:api
```

The committed collection `postman/DeskFlow.postman_collection.json` contains **54 requests / 111 assertions** covering health, public plans, refresh rotation and reuse detection, auth failures, RBAC, admin role management (including self-role 400), ticket CRUD, filters/search/pagination, Redis cache headers, status workflow, comments, stats, tenant isolation and cleanup. It creates a fresh tenant per run using a unique `runId`, so runs do not collide.

### CI — GitHub Actions

`.github/workflows/ci.yml` runs on every push and pull request:
- **frontend**: `npm ci`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.
- **backend-api**: MongoDB + Redis service containers, seed, start API with `KAFKA_ENABLED=false`, wait for health, run the Newman collection.

---

## Deployment

### Vercel (frontend) + hosted API backend

1. Deploy `backend/` (Dockerfile included) to any Node/Docker host with MongoDB, Redis and Kafka, or use `docker compose up -d mongo redis kafka backend`.
2. Import the repository in Vercel and set **Root Directory** to `frontend`.
3. Configure environment variables in Vercel:
   - `BACKEND_URL` = public HTTPS URL of the deployed backend.
   - `JWT_ACCESS_SECRET` = the same value as the backend's `JWT_ACCESS_SECRET`.
4. Deploy. Cookie auth is same-origin through Next.js route handlers, so the browser never calls the API directly.

> Deployment URL: see the final section of this README / report once the Vercel deployment is performed.

### Docker Compose fallback (full stack)

`docker-compose.yml` at the repo root builds `backend/` and `frontend/` images and starts MongoDB, Redis, Kafka, a one-shot idempotent seed job, the API on `:3000`, and the Next.js frontend on `:3001`.

```bash
docker compose up --build -d
# open http://localhost:3001
```

---

## Repository layout

```text
.
├── .github/workflows/ci.yml        # GitHub Actions: lint, typecheck, unit tests, build + Newman API job
├── backend/                        # Express 5 API (extended from Lab 3)
│   ├── src/                        # controllers, services, models, routes, sockets, consumers
│   ├── Dockerfile                  # production backend image
│   └── .env.example
├── frontend/                       # Next.js 15 App Router frontend
│   ├── src/app/                    # routes, route handlers (BFF/auth/SSE), Server Actions
│   ├── src/components/             # UI components + colocated Jest tests
│   ├── src/hooks/                  # TanStack Query hooks (tickets, comments, users, live events)
│   ├── src/lib/                    # auth, backend client, validation schemas, formatting, types
│   ├── e2e/                        # Playwright specs
│   ├── scripts/capture-evidence.mjs# reproducible screenshot capture for the report
│   ├── Dockerfile, .dockerignore, .env.example
│   └── package.json
├── postman/DeskFlow.postman_collection.json
├── docs/
│   ├── evidence/                   # saved Jest, Playwright, Newman, build, CI outputs
│   ├── screenshots/                # curated UI evidence (all pages, roles, live, rollback, dark, mobile)
│   └── report/                     # final Word/PDF report
├── docker-compose.yml              # full-stack fallback
└── README.md
```

---

## Deliverables checklist

- [x] Next.js 15 frontend with SSG, ISR, static auth pages, SSR dashboard, client-fetched tickets, detail page with `notFound()` / `loading.tsx` / `error.tsx`, admin role management.
- [x] JWT only in httpOnly cookies; BFF proxy; token refresh; middleware + server-side role checks; role-aware navigation.
- [x] Real-time updates across two browsers via Socket.IO → SSE bridge → TanStack Query invalidation / RSC refresh.
- [x] Optimistic status updates with rollback and inline error explanation.
- [x] Responsive layout, dark mode, skeletons, toasts, accessible forms.
- [x] Backend extensions: public plans endpoint, search, admin role endpoint, Kafka toggle, CORS config, rate-limit config, self-role guard, scoped cache invalidation.
- [x] Jest/RTL unit & component tests (27 passing), Playwright E2E (10 passing), Postman/Newman (54 requests, 111 assertions, 0 failed).
- [x] GitHub Actions workflow, `.env.example` files, Dockerfiles and Compose fallback, no committed secrets.
- [ ] Vercel public deployment (blocked on Vercel account token/login — pending user input).
- [ ] Final Word report (generated after deployment evidence is available).
