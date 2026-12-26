# Event Ticketing System (ETS)

ETS is a full-stack event ticketing, simulated payment, digital ticket issuance, and single-use gate check-in platform built with **Django REST Framework**, **React + TypeScript**, and **PostgreSQL**.

---

## 1. Project Overview

The platform supports the end-to-end event lifecycle across three distinct user roles:

- **Attendee:** Discovers published events, creates purchases, completes simulated payments, and accesses issued digital tickets with QR codes.
- **Organizer:** Creates, edits, and publishes events, manages ticket pricing and capacity, and monitors live ticket sales and check-in counts.
- **Door Staff:** Scans ticket QR codes via device camera or enters ticket UUIDs manually to receive immediate, single-use admission decisions.

---

## 2. Features by User Role

### Public & Attendee
- Public event discovery (`/`) and searchable/sortable event directory (`/events`).
- Event detail view (`/events/:slug`) with server-authoritative pricing and capacity.
- Public attendee registration (`POST /api/auth/register/`) and JWT login (`POST /api/auth/login/`).
- Upcoming events show remaining tickets; sold-out and ended events cannot be bought.
- Purchase creation (`POST /api/purchases/`) and simulated payment (`POST /api/purchases/{purchase_id}/pay/`) with dedicated success and failure states.
- Digital ticket wallet (`/attendee/tickets`) and mobile-friendly QR pass view (`/attendee/tickets/:code`) encoding the exact ticket UUID.

### Organizer
- Organizer dashboard (`/organizer/dashboard`) showing owned event counts, configured capacity, tickets sold, and checked-in admissions (`GET /api/events/mine/summary/`).
- Event management table (`/organizer/events`) with status filtering (`all`, `published`, `draft`, `cancelled`) and draft publication (`POST /api/events/{slug}/publish/`).
- Door staff assignment per event (**Staff** on the events table).
- Event photos: add, replace or remove one per event on the create and edit screens (JPG, PNG or WebP, up to 5 MB). Uploads are saved in `backend/media/` and served by Django only while `DEBUG` is on; a production deployment needs its web server or object storage to serve them. Sample event photos are from [Unsplash](https://unsplash.com/license).
- Event creation (`/organizer/events/new`) and editing (`/organizer/events/:slug/edit`) with React Hook Form + Zod validation and server-side capacity-invariant protection.

### Door Staff
- Gate Check-In Console (`/door-staff/check-in`): choose one of the events you are assigned to, then use browser camera QR scanning (`html5-qrcode`) and manual UUID fallback.
- Immediate backend-authoritative admission banners (`ADMITTED`, `REFUSED — ALREADY CHECKED IN`, `REFUSED — INVALID TICKET`, `REFUSED — NOT VALID FOR ENTRY` for another, cancelled or ended event, and `VERIFICATION ERROR`).

### System Administrator (`is_staff`)
- Manage all events and users, and inspect or revoke purchases, tickets and check-ins (`/organizer/operations`). Organizers can create Door Staff accounts.

### Lists
Every list is paginated (20 per page), with search, filtering and sorting done on the server.

---

## 3. Technology Stack

| Layer | Technology |
|---|---|
| Backend | Python 3.13, Django 5.2, Django REST Framework 3.18, SimpleJWT 5.5, drf-spectacular |
| Frontend | React 19, TypeScript (strict), Vite 8, Tailwind CSS 4, React Router 7, TanStack Query 5, Axios, React Hook Form, Zod, Lucide React, `qrcode.react`, `html5-qrcode`, Radix UI (dialogs and menus), GSAP (animation) |
| Database | PostgreSQL 16 (`psycopg` 3) |
| Images | Pillow (upload validation) |
| Containers | Docker Compose (`postgres:16-alpine`, `python:3.13-slim`, `node:24-alpine` + `nginx:1.27-alpine`) |

---

## 4. Architecture Overview

- **Backend (`backend/apps/`):** Modular Django apps (`accounts`, `events`, `tickets`, `checkins`) with thin DRF views, explicit role/object permissions (`permissions.py`), serializers for boundary validation, and transactional service modules (`services/`) using `transaction.atomic()` and `select_for_update()`.
- **Frontend (`frontend/src/`):** Feature-oriented architecture (`app/`, `components/ui/`, `features/{auth,events,purchases,tickets,organizer,checkins,users,admin}/`, `lib/api/`, `styles/`, `types/`). Axios handles JWT injection, single-flight refresh retry, and centralized error normalization (`ApiClientError`).

---

## 5. Repository Structure

```text
event-ticketing-system/
├── backend/
│   ├── apps/
│   │   ├── accounts/          # Custom User model, registration, JWT login/refresh, /me/
│   │   ├── events/            # Event model, public/organizer APIs, seed_sample_data
│   │   ├── tickets/           # Purchase, PaymentAttempt, Ticket models, services & APIs
│   │   └── checkins/          # CheckIn model, atomic admission service & API
│   ├── config/                # Django settings & root URLconf
│   ├── .env.example
│   ├── Dockerfile
│   └── manage.py
├── frontend/
│   ├── src/
│   │   ├── app/               # Layouts, providers, router
│   │   ├── components/ui/     # Shared ETS UI primitives
│   │   ├── features/          # auth, events, purchases, tickets, organizer, checkins, users, admin
│   │   ├── lib/api/           # Axios client, token storage, error normalization
│   │   ├── styles/            # Tailwind v4 @theme tokens
│   │   └── types/             # Shared API types
│   ├── .env.example
│   ├── .dockerignore
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
├── .dockerignore              # build context for the backend image
├── .env.example
├── CONTRIBUTING.md
├── docker-compose.yml
├── requirements.txt
└── README.md
```

---

## 6. Prerequisites

- **Local Development:** Python 3.13+, Node.js 20+ (tested on v24.18.0), PostgreSQL 15+
- **Docker:** Docker Engine + Docker Compose v2

---

## 7. Local Development Setup

### Backend
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy backend\.env.example backend\.env
# Edit backend\.env with your local PostgreSQL credentials and SECRET_KEY
python backend/manage.py migrate
python backend/manage.py seed_sample_data
python backend/manage.py runserver
```

### Frontend
```powershell
cd frontend
copy .env.example .env
npm ci
npm run dev
```

Open `http://localhost:5173`.

---

## 8. Environment Configuration

- **Root `.env.example`:** Used for Docker Compose (`DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_PORT`, `SECRET_KEY`, `DEBUG`, `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, `VITE_API_BASE_URL`).
- **`backend/.env.example`:** Django database and security settings.
- **`frontend/.env.example`:** `VITE_API_BASE_URL=http://localhost:8000/api`.

Never commit real `.env` files or production secrets.

---

## 9. Database & Migrations

```powershell
python backend/manage.py migrate
python backend/manage.py makemigrations --check --dry-run
```

PostgreSQL is required (database-level `CheckConstraint`s, `select_for_update()`, and `TransactionTestCase` concurrency tests rely on PostgreSQL semantics).

---

## 10. Docker Compose Setup

```bash
docker compose up --build
```

No `.env` file is needed for a local demo; copy `.env.example` to `.env` to change ports or credentials. Stop anything already using ports `5432`, `8000` or `5173` first (or set `DB_PORT` for the database).

Services started:
- `db` (`postgres:16-alpine` on port `5432` with `postgres_data` volume and `pg_isready` healthcheck)
- `backend` (runs migrations, seeds demo data idempotently, and serves Django on port `8000`; photos are kept in the `media_data` volume)
- `frontend` (builds Vite production bundle and serves via Nginx on port `5173`)

Open `http://localhost:5173`. Run the backend tests inside the stack with `docker compose exec backend python manage.py test apps`.

### CI/CD

`.github/workflows/ci-cd.yml` runs on every push to `main` and every pull request:

1. Backend system check, migration check and tests against PostgreSQL 16.
2. Frontend lint, tests and production build.
3. Docker Compose: builds the whole stack, checks the API, a sample photo, the web app and a demo login, then runs the browser test.
4. On `main` only, publishes `-backend` and `-frontend` images to GitHub Container Registry, tagged `latest` and with the commit SHA.

Delivery stops at the registry because there is no hosting target yet. The published images are **demo images** (development server, demo accounts with public passwords) and must not be exposed to the internet.

---

## 11. Sample Data & Demo Accounts

Run the idempotent seed command:

```powershell
python backend/manage.py seed_sample_data
```

### Development-Only Demo Credentials

| Role | Username | Password | Email |
|---|---|---|---|
| **Attendee** | `demo_attendee` | `DemoPass123!` | `attendee.demo@ets.local` |
| **Organizer** | `demo_organizer` | `DemoPass123!` | `organizer.demo@ets.local` |
| **Door Staff** | `demo_door_staff` | `DemoPass123!` | `doorstaff.demo@ets.local` |
| **System Admin** | `demo_admin` | `DemoPass123!` | `admin.demo@ets.local` |

The command also creates 6 published sample events and 1 draft event owned by `demo_organizer`. It also buys `demo_attendee` three tickets for the jazz evening and checks one in, so the ticket wallet, dashboard and door refusal can be tried at once. Running it again does not overwrite existing users or passwords, or sell more tickets.

---

## 12. Running Tests & Checks

### Backend Tests & System Checks
```powershell
python backend/manage.py test apps.accounts apps.events apps.tickets apps.checkins
python backend/manage.py check
python backend/manage.py makemigrations --check --dry-run
```

### Frontend Tests, Lint & Production Build
```powershell
cd frontend
npm test
npm run lint
npm run build
```

### End-to-end browser test

One Playwright test buys a ticket, admits it at the door and checks that a second scan is refused. It drives the running application with the sample data:

```bash
docker compose up --build --detach
cd frontend
npx playwright install chromium   # once
npm run test:e2e
```

Set `PW_CHANNEL=msedge` or `chrome` to use an installed browser instead of downloading one. Each run buys one ticket to the sample jazz evening.

---

## 13. API Endpoints Overview

Interactive documentation is served at `http://localhost:8000/api/docs/` (schema at `/api/schema/`).

- **Auth (`/api/auth/`):** `POST register/`, `POST login/`, `POST token/refresh/`, `GET|PATCH me/`, `GET|POST users/`, `GET|PATCH|DELETE users/{id}/`
- **Events (`/api/events/`):** `GET /` (published and not yet ended; `search`, `sort`), `POST /`, `GET mine/` (`status`), `GET mine/summary/`, `GET assigned/` (door staff), `GET|PUT {slug}/door-staff/`, `GET|PATCH|DELETE {slug}/`, `POST {slug}/publish/`, `POST {slug}/cancel/`, `GET mine/tickets/`, `GET {slug}/tickets/`
- **Tickets & Purchases (`/api/`):** `POST purchases/`, `POST purchases/{id}/pay/`, `GET tickets/mine/`, `GET tickets/mine/{code}/`, and admin routes under `tickets/admin/`
- **Check-Ins (`/api/checkins/`):** `POST /` with `{ticket_code, event_id}` (door staff), `GET /`, `GET|DELETE {id}/` (admin)

---

## 14. Key Architecture & Business-Rule Decisions

1. **Pending Purchases Do Not Reserve Inventory:** `create_purchase()` checks current capacity under an `Event` lock and creates a `pending` purchase without reserving stock. `process_simulated_payment()` re-acquires `Purchase` and `Event` row locks (`select_for_update()`), re-verifies remaining capacity against issued `Ticket` rows, and atomically creates `Ticket` records. This prevents abandoned pending carts from locking out legitimate buyers while guaranteeing zero overselling.
2. **Capacity Reduction Invariant:** `update_event()` locks the `Event` row with `select_for_update()` and rejects any `ticket_quantity` below `Ticket.objects.filter(event_id=...).count()`.
3. **Single-Use Admission:** `check_in_ticket()` locks the `Ticket` row (`select_for_update()`), checks for an existing `CheckIn`, and relies on PostgreSQL's `OneToOneField` unique constraint (`checkins_checkin_ticket_id_key`) as the final safeguard, translating only that constraint violation to HTTP `409 Conflict`.
4. **Existence-Hiding Authorization:** Private draft/cancelled events return `404` to non-owners, and `POST /api/purchases/{id}/pay/` returns `404` for both missing purchases and purchases owned by other attendees.
5. **A ticket is valid only at its own event:** the gate sends the event it is serving; tickets for another, cancelled or ended event are refused and stay unused.
6. **Ended events stop selling:** they leave the public list and reject purchase, payment, publication and check-in. There is no early-closing window for doors.
7. **Door staff work only their assigned events:** check-in returns `403` for any other event, before the ticket code is looked up, so codes cannot be probed. Events start with nobody assigned (the seed command assigns `demo_door_staff` to the sample events).
8. **No automatic refunds or purchase expiry (deliberate):** see the next section.
9. **Server-Authoritative Identity & Pricing:** Public registration forces `role=attendee`; `Purchase.save()` computes `total_amount` using `Decimal` arithmetic from the snapshotted `event.ticket_price`.
10. **Django REST Framework rather than Gin:** its ORM gives row locking and database constraints, which the two concurrency rules rest on, and authentication, permissions and migrations come built in.
11. **The database enforces the rules, not the screen:** the frontend hides what a role cannot do for convenience only; every check is repeated by the API.
12. **Uploaded photos on local disk:** the simplest thing that works under Compose. Uploads are limited to 5 MB JPG, PNG or WebP and opened with Pillow before being saved.

---

## 15. Known Limitations & Unfinished Work

- **No automatic refunds.** Cancelling an event removes it from public listing, blocks new purchases and payments, and makes its tickets fail at the door. Purchases stay `succeeded`, tickets stay in the attendee's wallet, and any money has to be returned outside the system.
- **Unpaid purchases never expire.** A `pending` purchase holds no inventory, so it cannot block other buyers. It can be paid later while the event is still on sale and has capacity, at the price recorded when it was created. An administrator can delete it.
- **Login rate limit:** 10 attempts per minute per address (`LOGIN_RATE_LIMIT`), counted separately in each server process. Behind a reverse proxy, set `NUM_PROXIES`, and use a shared cache with more than one process. The Django admin sign-in is not limited.
- **Token Revocation:** Logout is client-side; refresh-token rotation and blacklisting are not enabled. Tokens live in `localStorage`.
- **No purchase-history page** for attendees.
- **No event categories**, so there is no category filter.
- **Photos are served by Django only while `DEBUG` is on**, and are not resized.
- **Frontend tests are a small set** covering check-in, checkout, directory paging and route guards. One browser test covers buying and checking in. Business rules are covered by the backend suite.
- **Development server in Compose:** the backend container runs `runserver` and seeds demo accounts; it is not a production deployment.

---

## 16. Production-Readiness Priorities

In order of priority.

### One week to make it production-ready

| # | What | Why |
|---|---|---|
| 1 | Gunicorn behind Nginx, HTTPS, `DEBUG=False`, secrets from the environment, no demo seeding | The current setup leaks error details and has public passwords; nothing else matters until this is fixed |
| 2 | Object storage for photos, and automated, restore-tested database backups | Photos stop being served with `DEBUG` off, and sold tickets must survive a lost server |
| 3 | Real payment provider with signed, idempotent webhooks | No money can be taken without it, and repeated callbacks must not issue tickets twice |
| 4 | Refresh-token rotation and revocation, tokens in `HttpOnly` cookies | A stolen token currently stays usable after logout |
| 5 | Rate limits on purchase and check-in, and a shared cache for the login limit | Stops password guessing and ticket-code probing |
| 6 | Structured logs, error tracking and uptime alerts | A failing door on event night has to be noticed within minutes |
| 7 | Deploy step in CI/CD with a staging environment and rollback | Fixes must reach production safely and be reversible |

### Three months to make it production-ready

Everything in the week above, then:

| # | What | Why |
|---|---|---|
| 1 | Timed ticket holds during checkout, with expiry | Buyers should not lose a ticket while paying |
| 2 | Refunds, including automatic ones when an event is cancelled | Cancelling currently leaves money to be returned by hand |
| 3 | Email delivery of tickets and reminders through a task queue | Attendees need their QR code without signing in at the door |
| 4 | Offline-capable check-in with syncing between gates | Venue connectivity is unreliable, and queues cannot wait for it |
| 5 | Load testing for ticket release spikes, then caching and connection pooling | Row locks serialise buyers of one event; the limit should be known before a sell-out |
| 6 | Audit log, personal data retention and account recovery | Needed for disputes, privacy obligations and support |
| 7 | Ticket tiers, promo codes and categories | What organizers ask for once the basics are dependable |
| 8 | Sales reports and CSV exports | Organizers need to reconcile takings and attendance |
| 9 | Accessibility audit and Amharic localisation | Opens the product to more of its likely users |
