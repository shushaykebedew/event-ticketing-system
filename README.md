# Eventra — Event Ticketing System

Eventra is a full-stack event ticketing, simulated payment, digital ticket issuance, and single-use gate check-in platform built with **Django REST Framework**, **React + TypeScript**, and **PostgreSQL**.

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
| Frontend | React 19, TypeScript (strict), Vite 8, Tailwind CSS 4, React Router 7, TanStack Query 5, Axios, React Hook Form, Zod, Lucide React, `qrcode.react`, `html5-qrcode` |
| Database | PostgreSQL 16 (`psycopg` 3) |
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
│   │   ├── components/ui/     # Shared Eventra UI primitives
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
cp .env.example .env
docker compose up --build
```

Services started:
- `db` (`postgres:16-alpine` on port `5432` with `postgres_data` volume and `pg_isready` healthcheck)
- `backend` (runs migrations, seeds demo data idempotently, and serves Django on port `8000`)
- `frontend` (builds Vite production bundle and serves via Nginx on port `5173`)

> **Note:** Docker is not installed in the assessment build environment where this repository was authored, so `docker compose up --build` runtime execution remains to be verified in a Docker-enabled environment.

---

## 11. Sample Data & Demo Accounts

Run the idempotent seed command:

```powershell
python backend/manage.py seed_sample_data
```

### Development-Only Demo Credentials

| Role | Username | Password | Email |
|---|---|---|---|
| **Attendee** | `demo_attendee` | `DemoPass123!` | `attendee.demo@eventra.local` |
| **Organizer** | `demo_organizer` | `DemoPass123!` | `organizer.demo@eventra.local` |
| **Door Staff** | `demo_door_staff` | `DemoPass123!` | `doorstaff.demo@eventra.local` |
| **System Admin** | `demo_admin` | `DemoPass123!` | `admin.demo@eventra.local` |

The command also creates 6 published sample events and 1 draft event owned by `demo_organizer`. It uses `get_or_create` and does not overwrite existing users or passwords.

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

---

## 15. Known Limitations & Unfinished Work

- **No automatic refunds.** Cancelling an event removes it from public listing, blocks new purchases and payments, and makes its tickets fail at the door. Purchases stay `succeeded`, tickets stay in the attendee's wallet, and any money has to be returned outside the system.
- **Unpaid purchases never expire.** A `pending` purchase holds no inventory, so it cannot block other buyers. It can be paid later while the event is still on sale and has capacity, at the price recorded when it was created. An administrator can delete it.
- **Token Revocation:** Logout is client-side; refresh-token rotation and blacklisting are not enabled. Tokens live in `localStorage`.
- **No purchase-history page** for attendees.
- **No event images or categories.**
- **Frontend tests are a small set** covering check-in, checkout, directory paging and route guards. Business rules are covered by the backend suite.
- **Development server in Compose:** the backend container runs `runserver` and seeds demo accounts; it is not a production deployment.

---

## 16. Production-Readiness Priorities

### One Week to Production-Ready
1. **Production serving and settings:** Gunicorn/WhiteNoise, HTTPS/HSTS, `DEBUG=False`, and no demo seeding. Without this it cannot safely be exposed.
2. **Real Payment Gateway & Webhooks:** Replace `process_simulated_payment` with an idempotent payment provider integration (signed webhooks + server-side verification).
3. **JWT Rotation, Blacklisting & HttpOnly Cookies:** Enable `ROTATE_REFRESH_TOKENS`, `BLACKLIST_AFTER_ROTATION`, a server-side `/api/auth/logout/` endpoint, and `HttpOnly` cookie transport to mitigate XSS token theft.
4. **Rate Limiting & Error Monitoring:** Add `ScopedRateThrottle` on auth/purchase/check-in endpoints, and structured logging + Sentry.
5. **CI/CD & Automated E2E:** Run PostgreSQL tests, frontend tests, `eslint`, `tsc`, `vite build`, and Playwright smoke tests on every pull request.

### Three Months to Production-Ready
1. **Short-Lived Inventory Holds (Redis/DB TTL):** Add timed checkout reservations (e.g., 10-minute hold) with automatic expiration so attendees do not lose seats mid-checkout.
2. **Tiered Ticketing & Dynamic Pricing:** Support multiple ticket tiers (GA, VIP, Early Bird), promo codes, and gateway refunds for cancellations.
3. **Full Organizer Analytics & CSV Exports:** Add time-series sales revenue, attendee manifests, and downloadable check-in/financial audit reports.
4. **Email & Calendar Delivery:** Asynchronous Celery/worker queue for transactional ticket PDF/QR email delivery and reminders.
5. **Observability, Load Testing & Multi-Gate Sync:** Prometheus/OpenTelemetry metrics, k6 load testing for flash-sale spikes, and offline-resilient door-staff check-in sync.
