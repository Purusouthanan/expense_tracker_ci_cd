# System Architecture Document

**Product Name:** LedgerFlow — Personal Expense Tracker (working title)  
**Document Version:** 1.0.0  
**Target Release:** v1.0.0 (MVP)  
**Aligned With:** [PRD.md](PRD.md) (v1.0.0)  
**Status:** Approved for Implementation Planning  
**Last Updated:** 2026-12-23  
**Architecture Style:** Modular Monolith (3-Tier Containerized Web Application)

---

## Table of Contents

1. [High-Level Architecture](#1-high-level-architecture)
2. [Architecture Diagram](#2-architecture-diagram)
3. [Component Responsibilities](#3-component-responsibilities)
4. [Frontend Architecture](#4-frontend-architecture)
5. [Backend Architecture](#5-backend-architecture)
6. [Frontend–Backend Communication Flow](#6-frontendbackend-communication-flow)
7. [API Architecture](#7-api-architecture)
8. [Database Architecture & ER Diagram](#8-database-architecture--er-diagram)
9. [Database Interaction Flow](#9-database-interaction-flow)
10. [Docker Container Architecture](#10-docker-container-architecture)
11. [Docker Networking Explanation](#11-docker-networking-explanation)
12. [Database Persistence Strategy](#12-database-persistence-strategy)
13. [CI/CD Pipeline Architecture](#13-cicd-pipeline-architecture)
14. [Environment Configuration](#14-environment-configuration)
15. [Security Considerations](#15-security-considerations)
16. [Technology Decisions and Reasoning](#16-technology-decisions-and-reasoning)

---

## 1. High-Level Architecture

LedgerFlow follows a **modular monolithic, 3-tier containerized architecture**. All domain logic lives inside a single cohesive FastAPI backend service separated into explicit internal layers, paired with a static framework-free frontend served by Nginx and backed by a single PostgreSQL 16 database.

### 1.1 Architectural Principles
- **Separation of Concerns:** Frontend handles presentation and UX feedback; Nginx handles static asset delivery, security headers, and reverse proxying; FastAPI owns all business logic, validation, and aggregations; PostgreSQL guarantees relational integrity and durable ACID storage.
- **Zero Unnecessary Complexity:** No microservices, message brokers, caches, or frontend build toolchains in v1.0.0. Complexity is introduced only where it teaches or delivers real production value (migrations, exact decimals, reverse proxy, containers, CI/CD).
- **Exact Financial Semantics:** Monetary values use `NUMERIC(12, 2)` in PostgreSQL, `Decimal` in Python, and fixed 2-decimal strings (`"42.50"`) in JSON responses.
- **Environment Parity:** The exact same codebase supports both **local development** (host Python + local PostgreSQL or containerized PostgreSQL) and **full Docker Compose execution** solely by switching environment variables.
- **Evolution Readiness:** Clean module boundaries, UUID primary keys, UTC timestamps, `CHECK`-constrained categories, and versioned Alembic migrations allow smooth evolution toward authentication, budgets, and multi-user SaaS (`v2.0`).

### 1.2 Target Repository Structure
The planned repository layout cleanly separates the three tiers, migrations, tests, and DevOps assets:

```text
expense_tracker/
├── PRD.md
├── SYSTEM_ARCHITECTURE.md
├── .env.example                 # Safe non-secret configuration template
├── .gitignore                   # Excludes .env, caches, local data
├── docker-compose.yml           # Multi-container orchestration (db, backend, frontend)
├── README.md                    # Setup, architecture, testing, CI/CD guide
├── .github/
│   └── workflows/
│       └── docker-publish.yml   # GitHub Actions lint, test, build, publish pipeline
├── backend/
│   ├── Dockerfile               # Multi-stage Python image (non-root runtime)
│   ├── alembic.ini              # Alembic config (reads DATABASE_URL from env)
│   ├── pyproject.toml           # Dependencies & ruff/pytest configuration
│   ├── alembic/
│   │   ├── env.py               # Dynamic metadata & env-driven DB connection
│   │   └── versions/
│   │       └── 0001_create_expenses_table.py
│   ├── app/
│   │   ├── main.py              # FastAPI app factory, middleware, exception handlers
│   │   ├── core/
│   │   │   ├── config.py        # Pydantic Settings (env var parsing & validation)
│   │   │   ├── constants.py     # Canonical 8 categories & UI metadata
│   │   │   ├── exceptions.py    # Domain exceptions & uniform error envelope
│   │   │   └── logging.py       # Structured logging & request_id context
│   │   ├── db/
│   │   │   ├── base.py          # DeclarativeBase + deterministic naming conventions
│   │   │   └── session.py       # SQLAlchemy Engine, SessionLocal, get_db dependency
│   │   ├── models/
│   │   │   └── expense.py       # SQLAlchemy Expense ORM model
│   │   ├── schemas/
│   │   │   ├── common.py        # Error envelope, pagination, health schemas
│   │   │   ├── category.py      # Category metadata response schema
│   │   │   ├── dashboard.py     # KPI summary, breakdown, monthly trends schemas
│   │   │   └── expense.py       # Create/Update/Response/List schemas & validators
│   │   ├── services/
│   │   │   ├── expense_service.py    # CRUD, filtering, sorting, pagination, escaping
│   │   │   └── dashboard_service.py  # SQL aggregation queries & contiguous months
│   │   └── api/
│   │       └── v1/
│   │           ├── router.py    # Aggregates v1 routers under /api/v1
│   │           └── endpoints/
│   │               ├── health.py
│   │               ├── categories.py
│   │               ├── dashboard.py
│   │               └── expenses.py
│   └── tests/
│       ├── conftest.py          # Real PostgreSQL test fixture & client
│       ├── test_health.py
│       ├── test_categories.py
│       ├── test_expenses.py
│       └── test_dashboard.py
└── frontend/
    ├── Dockerfile               # Lightweight Nginx image serving static files
    ├── nginx/
    │   └── default.conf         # Static hosting, SPA fallback, /api/v1 reverse proxy
    ├── index.html               # Semantic app shell & accessible modals
    ├── css/
    │   ├── tokens.css           # Design tokens (colors, typography, spacing, radii)
    │   ├── base.css             # Reset, typography, tabular numerals, utilities
    │   ├── layout.css           # Sidebar, header, responsive grid breakpoints
    │   └── components.css       # Cards, tables, badges, modals, toasts, skeletons
    ├── js/
    │   ├── main.js              # App bootstrap, navigation router, event wiring
    │   ├── api.js               # Fetch wrapper, error parsing, request tracing
    │   ├── state.js             # Lightweight centralized UI/filter state store
    │   ├── utils/
    │   │   ├── format.js        # Currency, date, percentage, relative display helpers
    │   │   ├── dom.js           # Safe DOM creation (textContent-only, zero XSS)
    │   │   └── validate.js      # Client-side form validation matching backend rules
    │   └── components/
    │       ├── dashboard.js     # KPI cards, recent transactions, period toggles
    │       ├── charts.js        # Monthly trend bar chart & category donut chart
    │       ├── expensesTable.js # Filter toolbar, sortable table, mobile cards, pager
    │       ├── expenseModal.js  # Shared Add/Edit accessible modal dialog
    │       ├── deleteModal.js   # Confirmation dialog before permanent deletion
    │       ├── detailDrawer.js  # Optional P1 full expense detail drawer
    │       └── toast.js         # Accessible live-region toast notifications
    └── vendor/
        └── chart.umd.min.js     # Self-hosted pinned charting library (zero CDN dep)
```

---

## 2. Architecture Diagram

### 2.1 Full Runtime System Architecture (Docker Compose)

```mermaid
flowchart TB
    Client["User Browser (Desktop / Tablet / Mobile)"]

    subgraph Host["Host Machine"]
        subgraph Net["Docker Bridge Network (ledgerflow-net)"]
            subgraph FE["frontend Container (Nginx)"]
                Static["Static Files (HTML5 / CSS3 / Vanilla JS)"]
                Proxy["Reverse Proxy (/api/v1/* -> backend:8000)"]
            end

            subgraph BE["backend Container (FastAPI + Uvicorn)"]
                MW["Middleware (Request-ID, Logging, CORS)"]
                API["API Layer (/api/v1 Endpoints)"]
                SVC["Service Layer (Business Logic & Aggregations)"]
                ORM["SQLAlchemy 2.x ORM & Session Pool"]
                Alembic["Alembic Migrations (upgrade head)"]
            end

            subgraph DB["db Container (PostgreSQL 16)"]
                PG["PostgreSQL Engine (:5432)"]
            end
        end

        Vol[("Named Docker Volume (postgres_data)")]
    end

    Client -->|"HTTP :8080"| Static
    Client -->|"HTTP :8080 /api/v1/*"| Proxy
    Proxy -->|"HTTP :8000 /api/v1/*"| MW
    MW --> API
    API --> SVC
    SVC --> ORM
    ORM -->|"TCP :5432 (psycopg)"| PG
    Alembic -.->|"Pre-start schema migration"| PG
    PG --- Vol
```

### 2.2 Dual Execution Modes
| Mode | Frontend | Backend | Database | Routing |
|---|---|---|---|---|
| **Local Development** | Opened via Live Server / simple HTTP server (e.g., `:5500` or `:8080`) | Host `uvicorn` with `--reload` on `:8000` | Local PostgreSQL on `localhost:5432` **or** `docker compose up db` | Frontend calls `http://localhost:8000/api/v1/*` with `CORS_ORIGINS` allowing dev origin |
| **Containerized (Docker Compose)** | `frontend` Nginx container on host `:8080` | `backend` container internal `:8000` | `db` PostgreSQL container internal `:5432` | Same-origin `http://localhost:8080/api/v1/*` proxied internally to `http://backend:8000` |

---

## 3. Component Responsibilities

| Component | Primary Responsibilities | Explicit Non-Responsibilities |
|---|---|---|
| **Nginx (`frontend` container)** | Serve static HTML/CSS/JS/vendor assets with gzip & caching headers; handle client route fallback to `index.html`; proxy `/api/v1/*` to `backend:8000`; attach HTTP security headers | No business logic, no direct database access, no payload transformation |
| **Vanilla JS UI** | Render modern fintech dashboard and expenses views; manage local UI state (filters, pagination, modals); perform UX-level validation; handle 5 UI states (loading, populated, empty, filtered-empty, error) | Never authoritative for validation, currency totals, timezone "today", or category definitions |
| **FastAPI App & Middleware (`main.py`)** | Boot application, attach `X-Request-ID`, emit structured access logs, configure `CORS_ORIGINS`, register global exception handlers returning standard error envelope, expose OpenAPI docs (env-toggleable) | No inline SQL queries or domain rules inside route handlers |
| **API Routers (`api/v1/endpoints/*`)** | Parse path/query/body inputs via Pydantic, call service functions, map domain results to HTTP status codes (`200`, `201`, `204`, `400`, `404`, `422`, `503`) | No direct ORM session management beyond injecting `Depends(get_db)` |
| **Pydantic Schemas (`schemas/*`)** | Validate request constraints (trimmed description, exact `Decimal` amount `> 0` with `<= 2` decimals, canonical category, valid date bounds), serialize response models cleanly (fixed 2-decimal strings, UTC ISO timestamps) | No database I/O |
| **Service Layer (`services/*`)** | Enforce business rules (`start_date <= end_date`, future-date rejection using `APP_TIMEZONE`), build dynamic filtered/sorted/paginated queries with wildcard-escaped `ILIKE`, compute dashboard KPIs/breakdowns/contiguous monthly series in SQL | No HTTP status codes or FastAPI `Request`/`Response` objects |
| **SQLAlchemy Models & DB Session (`models/*`, `db/*`)** | Define declarative `Expense` mapping, naming conventions, connection pool settings, and transactional session lifecycle (`commit` on success, `rollback` on exception, `close` always) | No `Base.metadata.create_all()` at runtime |
| **PostgreSQL 16** | Persist expenses durably with ACID guarantees; enforce `PRIMARY KEY`, `NOT NULL`, and named `CHECK` constraints; execute aggregations (`SUM`, `COUNT`, `GROUP BY`, `DATE_TRUNC`) via indexes | No application-specific formatting |
| **Alembic** | Track and apply deterministic, reversible database schema migrations (`upgrade head` / `downgrade`) | Never holds hardcoded database credentials |

---

## 4. Frontend Architecture

The frontend uses **vanilla HTML5, CSS3, and ES Modules** with zero bundler or framework runtime dependencies, matching the PRD's clean learning scope and fast container builds.

### 4.1 Dashboard & Navigation Structure
- **Persistent App Shell (`index.html`):**
  - **Sidebar Navigation (Desktop `>= 1024px`, fixed `240px`)** / **Top Drawer or Compact Nav (Tablet/Mobile)**: Switches cleanly between **Dashboard** (`#/`) and **Expenses** (`#/expenses`).
  - **Slim Top Header (`64px`):** Displays current view title, optional reference date/currency indicator, and the primary **"+ Add Expense"** CTA button.
  - **Main Content Area (`<main>`):** Dynamically displays either the Dashboard view or the Expenses view (hash-based routing ensures refreshes preserve the active view and filters without server rewrite complexity).
- **Dashboard View Layout:**
  1. **KPI Row (4 cards):** Total Expenses, This Month (with optional MoM delta), Today, Total Transactions.
  2. **Analytics Row (7 / 5 grid on desktop, stacked on tablet/mobile):**
     - Left (7 cols): **Monthly Spending Trends** bar chart with `6M` / `12M` toggle.
     - Right (5 cols): **Category-wise Breakdown** donut chart + ordered legend with `This Month` / `All Time` toggle (clicking a category navigates to `#/expenses?category=<name>`).
  3. **Recent Transactions Card:** 5 latest expenses ordered by `expense_date DESC, created_at DESC` + `"View all expenses →"` link.
- **Expenses View Layout:**
  1. **Filter Toolbar:** Debounced (`300 ms`) description search input, Category dropdown, Date Range quick-preset chips (`All Time`, `Today`, `Last 7 Days`, `This Month`, `Last Month`), custom Start/End date inputs, and **Clear Filters** action.
  2. **Active Filter Summary Bar:** Shows active chips, matching record count, and filtered total amount (`total_amount`).
  3. **Data Display:** Sortable table on desktop/tablet (`Date`, `Description`, `Category`, `Amount`, `Created` [desktop only], `Actions`), automatically switching to stacked transaction cards on mobile (`< 768px`).
  4. **Pagination Bar:** Item range (`"1–20 of 84"`), page-size selector (`10`, `20`, `50`), Previous/Next controls.
- **Shared Overlays:** Accessible **Add/Edit Expense Modal** (`role="dialog"`, focus trap, `Esc` to close), **Delete Confirmation Modal**, optional **Expense Detail Drawer (P1)**, and **Toast Notification Region** (`aria-live="polite"`).

### 4.2 JavaScript Module Architecture
| Module | Responsibility |
|---|---|
| `main.js` | Bootstraps app, fetches `/api/v1/categories` once, initializes hash router, attaches global event listeners |
| `api.js` | Single gateway for all `fetch()` calls; resolves API base URL dynamically (same-origin `/api/v1` by default); attaches `X-Request-ID`; parses uniform error envelope into typed `ApiError`; handles timeouts and network failures |
| `state.js` | Simple immutable-style pub/sub state object holding: `categories`, `currency`, `asOfDate`, `dashboard` toggles (`months`, `breakdownPeriod`), `filters` (`search`, `category`, `startDate`, `endDate`, `sortBy`, `sortOrder`, `page`, `pageSize`), and loading/error status per panel |
| `utils/format.js` | Currency formatting via `Intl.NumberFormat` using server-provided `currency` (strictly treating API string amounts safely), date formatting, percentage display |
| `utils/dom.js` | Helper functions for safe element creation using `textContent` / `setAttribute` (no raw `innerHTML` with user data), skeleton builders |
| `utils/validate.js` | Mirrors backend Pydantic rules for blur/submit validation (`description` 1–255 trimmed, `amount` `> 0` & `<= 999999999.99` & `<= 2` decimals, valid category, `expense_date <= asOfDate`) |
| `components/*` | Focused rendering modules for Dashboard KPIs, Charts, Expenses Table/Cards, Modals, Detail Drawer, and Toasts |

### 4.3 State Management Strategy
No Redux/external store is needed. A lightweight centralized store (`state.js`) follows unidirectional data flow:
1. User interaction triggers an action (e.g., typing in search, switching trend window, saving an expense).
2. Action updates `state` (and mirrors `filters`/`page` into URL hash query string for refresh persistence).
3. Affected view component re-renders immediately (loading skeleton → API response → populated/empty/error UI).
4. Mutations (`POST`, `PUT`, `DELETE`) invalidate and re-fetch authoritative data from the backend—the UI **never** tries to compute or patch KPI totals locally.

### 4.4 Responsive Layout Strategy
- **CSS Custom Properties (`tokens.css`):** Single source of truth for palette, spacing (`4px` base unit), radii, elevation, and typography (`tabular-nums` enforced on all numeric columns/KPIs).
- **Mobile-first Grid & Flexbox (`layout.css`):**
  - **Mobile (`< 768px`):** 1–2 column KPI stack, 1-column charts, card-based transaction list (zero horizontal table overflow).
  - **Tablet (`768px–1023px`):** 2×2 KPI grid, stacked charts, compact table (hiding `Created` column).
  - **Desktop (`>= 1024px`):** Fixed `240px` sidebar, 4-column KPI row, `7/5` chart split, full table inside `1400px` max-width container.
- **Self-Hosted Assets:** Charting library (`chart.umd.min.js`) and optional Inter WOFF2 fonts are bundled locally inside `frontend/` so Docker offline environments work reliably without external CDNs.

---

## 5. Backend Architecture

### 5.1 Layered Modular Monolith Design
Every backend request travels strictly downward through well-defined layers:

```mermaid
flowchart LR
    REQ["HTTP Request"] --> MW["Middleware (Request-ID / Logging / CORS)"]
    MW --> RTR["API Router (api/v1/endpoints/*)"]
    RTR --> SCH["Pydantic Schema Validation"]
    SCH --> SVC["Service Layer (services/*)"]
    SVC --> MDL["SQLAlchemy ORM (models/expense.py)"]
    MDL --> DB[("PostgreSQL 16")]
    DB --> MDL --> SVC --> SCH --> RES["JSON Response / Error Envelope"]
```

### 5.2 Core Backend Modules
1. **Configuration (`core/config.py`):**
   - Uses `pydantic-settings` (`BaseSettings`) to load and validate environment variables on startup (`DATABASE_URL`, `APP_ENV`, `APP_TIMEZONE`, `DEFAULT_CURRENCY`, `LOG_LEVEL`, `CORS_ORIGINS`).
   - Validates `APP_TIMEZONE` via Python's `zoneinfo.ZoneInfo` so misconfigured timezone names fail fast at boot rather than mid-request.
   - Fails fast with clear error messages if required DB settings are missing.
2. **Canonical Constants (`core/constants.py`):**
   - Single Python source of truth for the 8 categories (`Food`, `Transportation`, `Shopping`, `Entertainment`, `Healthcare`, `Education`, `Bills`, `Other`) and their visual tokens (`icon`, `color`, `bg_color`), consumed by Pydantic enums, SQLAlchemy `CHECK` constraints, and `GET /api/v1/categories`.
3. **Database Layer (`db/base.py`, `db/session.py`):**
   - Configures SQLAlchemy `MetaData` with deterministic naming conventions (`ix_`, `uq_`, `ck_`, `fk_`, `pk_`).
   - Creates a pooled SQLAlchemy 2.x Engine (`pool_pre_ping=True`, configurable pool size) using the `psycopg` driver (`postgresql+psycopg://`).
   - Exposes `get_db()` FastAPI generator dependency ensuring every request receives a clean session and always closes it afterward.
4. **ORM Model (`models/expense.py`):**
   - Defines `Expense` mapped to table `expenses` with `UUID`, `VARCHAR(255)`, `NUMERIC(12, 2)`, `VARCHAR(32)`, `DATE`, and UTC `TIMESTAMPTZ` columns plus named `CHECK` constraints and composite indexes.
5. **Schemas (`schemas/*`):**
   - Separate request and response DTOs (`ExpenseCreate`, `ExpenseUpdate`, `ExpenseResponse`, `ExpenseListResponse`, `DashboardSummaryResponse`, `CategoryBreakdownResponse`, `MonthlyTrendsResponse`, `ErrorResponse`).
   - Custom Pydantic validators enforce trimmed non-empty descriptions, finite `Decimal` amounts (`> 0.00`, `<= 999999999.99`, max 2 decimal places, rejecting booleans), exact category enum, and calendar date bounds (`>= 2000-01-01` and `<= today` in `APP_TIMEZONE`).
   - Custom serializers format `Decimal` as fixed 2-decimal strings (`"42.50"`) and timestamps as UTC ISO-8601 (`"...Z"`).
6. **Service Layer (`services/*`):**
   - `expense_service.py`: Handles `create`, `get_by_id`, `list` (combined `AND` filters, escaped `ILIKE` search, allowlisted sorting with deterministic tie-breaker `created_at DESC, id DESC`, pagination, filtered `SUM`/`COUNT`), `update` (explicitly refreshes `updated_at`), and `delete`.
   - `dashboard_service.py`: Computes timezone-aware `today`, `current_month`, and `previous_month` bounds using calendar arithmetic (via `APP_TIMEZONE`); executes PostgreSQL `SUM`/`COUNT`/`GROUP BY`/`DATE_TRUNC` aggregations; zero-fills missing months in `monthly-trends` for a contiguous chronological series.
7. **Error Handling (`core/exceptions.py`):**
   - Defines explicit domain exceptions (`ExpenseNotFoundError`, `InvalidDateRangeError`, `DatabaseUnavailableError`).
   - Registers global FastAPI exception handlers in `main.py` for:
     - `RequestValidationError` → `422` (`VALIDATION_ERROR` with field-level `details[]`)
     - `ExpenseNotFoundError` → `404` (`EXPENSE_NOT_FOUND`)
     - `InvalidDateRangeError` → `400` (`INVALID_DATE_RANGE`)
     - `SQLAlchemyError` / unhandled `Exception` → `500` (`INTERNAL_SERVER_ERROR`, sanitized message, full traceback logged internally with `request_id`)
   - Guarantees **100% of error responses** match the PRD standard error envelope.

---

## 6. Frontend–Backend Communication Flow

### 6.1 End-to-End Request Lifecycle (Example: Creating an Expense)

```mermaid
sequenceDiagram
    actor U as User
    participant UI as Vanilla JS (expenseModal.js)
    participant API_C as api.js
    participant NGX as Nginx (:8080)
    participant BE as FastAPI (:8000)
    participant SVC as expense_service.py
    participant DB as PostgreSQL (:5432)

    U->>UI: Fills form & clicks "Save Expense"
    UI->>UI: Client validation (validate.js)
    UI->>UI: Disables Submit button (prevents double submit)
    UI->>API_C: createExpense(payload)
    API_C->>NGX: POST /api/v1/expenses (JSON, X-Request-ID)
    NGX->>BE: proxy_pass http://backend:8000/api/v1/expenses
    BE->>BE: Pydantic validates ExpenseCreate schema
    alt Invalid payload
        BE-->>NGX: 422 VALIDATION_ERROR (standard envelope)
        NGX-->>API_C: 422 JSON
        API_C-->>UI: Throws ApiError(details)
        UI-->>U: Shows inline errors, keeps input, re-enables button
    else Valid payload
        BE->>SVC: create_expense(db, payload)
        SVC->>DB: INSERT INTO expenses (...) RETURNING *
        DB-->>SVC: Committed Expense row
        SVC-->>BE: Expense ORM object
        BE-->>NGX: 201 Created (ExpenseResponse JSON, X-Request-ID)
        NGX-->>API_C: 201 JSON
        API_C-->>UI: Returns created expense
        UI->>UI: Closes modal, shows toast, re-fetches active view
    end
```

### 6.2 Communication Standards
- **Base URL:** `/api/v1` (relative path in Docker Compose so Nginx proxies seamlessly over the same origin).
- **Content Negotiation:** `Content-Type: application/json; charset=utf-8` on requests with bodies; `204 No Content` has an empty body on `DELETE`.
- **Correlation:** `X-Request-ID` is generated by the backend (or echoed if supplied) on every response and included in error JSON bodies so frontend errors can be traced directly in backend logs.
- **Parallel Fetching:** On Dashboard load, independent `GET` requests (`categories`, `summary`, `category-breakdown`, `monthly-trends`, recent `expenses`) fire concurrently via `Promise.allSettled()` so a single slow or failed card never blocks the entire page.
- **Search Debouncing:** Description search cancels/defers outgoing requests by `300 ms` (and optionally aborts superseded in-flight fetches using `AbortController` to prevent out-of-order stale results).

---

## 7. API Architecture

All endpoints match [PRD.md Section 9](PRD.md#9-api-level-requirements) verbatim and are grouped under `/api/v1`:

| Router Module | Method | Endpoint | Purpose | Success | Key Error Codes |
|---|---|---|---|---|---|
| `health.py` | `GET` | `/api/v1/health` | Liveness & DB readiness (`SELECT 1`) | `200 OK` | `503 DATABASE_UNAVAILABLE` |
| `categories.py` | `GET` | `/api/v1/categories` | 8 canonical categories + color/icon metadata | `200 OK` | — |
| `dashboard.py` | `GET` | `/api/v1/dashboard/summary` | KPI totals, txn count, currency, `as_of_date` | `200 OK` | `500` |
| `dashboard.py` | `GET` | `/api/v1/dashboard/category-breakdown` | Totals/counts/share (`period` or custom dates) | `200 OK` | `400`, `422` |
| `dashboard.py` | `GET` | `/api/v1/dashboard/monthly-trends` | Contiguous `1..24` month series (default `6`) | `200 OK` | `422` |
| `expenses.py` | `GET` | `/api/v1/expenses` | Search, filter, sort, paginate + filtered sum | `200 OK` | `400`, `422` |
| `expenses.py` | `GET` | `/api/v1/expenses/{expense_id}` | Single expense detail (UUID) | `200 OK` | `404`, `422` |
| `expenses.py` | `POST` | `/api/v1/expenses` | Create expense | `201 Created` | `422` |
| `expenses.py` | `PUT` | `/api/v1/expenses/{expense_id}` | Full update of mutable fields | `200 OK` | `404`, `422` |
| `expenses.py` | `DELETE` | `/api/v1/expenses/{expense_id}` | Permanent delete | `204 No Content` | `404`, `422` |

### 7.1 Uniform Error Envelope
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "One or more fields are invalid.",
    "details": [
      {
        "field": "amount",
        "message": "Amount must be greater than 0.00."
      }
    ],
    "request_id": "req_7c1d9e40b21a"
  }
}
```

### 7.2 OpenAPI Documentation Strategy
- FastAPI automatically generates OpenAPI 3.x specs at `/openapi.json`, interactive Swagger UI at `/docs`, and ReDoc at `/redoc`.
- In Nginx, `/docs`, `/redoc`, and `/openapi.json` can optionally be proxied in `development` mode and disabled via FastAPI settings (`docs_url=None`, `redoc_url=None`) when `APP_ENV=production`.

---

## 8. Database Architecture & ER Diagram

### 8.1 Entity-Relationship Diagram

```mermaid
erDiagram
    EXPENSES {
        uuid id PK "DEFAULT gen_random_uuid()"
        varchar_255 description "NOT NULL, trimmed non-empty"
        numeric_12_2 amount "NOT NULL, CHECK > 0 AND <= 999999999.99"
        varchar_32 category "NOT NULL, CHECK IN (8 categories)"
        date expense_date "NOT NULL, CHECK >= 2000-01-01"
        timestamptz created_at "NOT NULL, DEFAULT CURRENT_TIMESTAMP (UTC)"
        timestamptz updated_at "NOT NULL, DEFAULT CURRENT_TIMESTAMP (UTC)"
    }
```

> **Future v2.0 Evolution Note:** When authentication is added in v2.0, a `users` table and a foreign key `expenses.user_id -> users.id` will be introduced via Alembic migration without changing the core `expenses` identity type (`UUID`).

### 8.2 Schema Specification (`expenses`)

| Column | Type | Null | Default | Constraint Name & Rule |
|---|---|---|---|---|
| `id` | `UUID` | `NO` | `gen_random_uuid()` | `pk_expenses`: `PRIMARY KEY (id)` |
| `description` | `VARCHAR(255)` | `NO` | — | `ck_expenses_description_not_blank`: `char_length(btrim(description)) > 0` |
| `amount` | `NUMERIC(12, 2)` | `NO` | — | `ck_expenses_amount_positive`: `amount > 0 AND amount <= 999999999.99` |
| `category` | `VARCHAR(32)` | `NO` | — | `ck_expenses_category_valid`: `category IN ('Food','Transportation','Shopping','Entertainment','Healthcare','Education','Bills','Other')` |
| `expense_date` | `DATE` | `NO` | — | `ck_expenses_date_min`: `expense_date >= DATE '2000-01-01'` (upper bound `<= today` in `APP_TIMEZONE` enforced by service/schema) |
| `created_at` | `TIMESTAMPTZ` | `NO` | `CURRENT_TIMESTAMP` | Immutable UTC audit timestamp |
| `updated_at` | `TIMESTAMPTZ` | `NO` | `CURRENT_TIMESTAMP` | Updated on every `PUT` mutation |

### 8.3 Index Architecture
| Index Name | Columns / Definition | Queries Accelerated |
|---|---|---|
| `pk_expenses` | `PRIMARY KEY (id)` | Single-row `GET`, `PUT`, `DELETE` |
| `ix_expenses_date_created` | `(expense_date DESC, created_at DESC)` | Default list sort, recent 5 transactions, date-range filters, monthly trends |
| `ix_expenses_category_date` | `(category, expense_date DESC)` | Category filter combined with date ordering & category breakdown |
| `ix_expenses_description_trgm` *(optional P1)* | GIN (`pg_trgm`) on `description` | Substring `ILIKE` acceleration only if table scales past ~50k rows |

---

## 9. Database Interaction Flow

### 9.1 Session & Transaction Lifecycle

```mermaid
sequenceDiagram
    participant RTR as FastAPI Endpoint
    participant DEP as get_db() Dependency
    participant SVC as Service Layer
    participant POOL as SQLAlchemy Engine Pool
    participant PG as PostgreSQL 16

    RTR->>DEP: Request enters endpoint
    DEP->>POOL: Acquire session (pool_pre_ping)
    POOL-->>DEP: DB Session
    DEP->>RTR: Injects Session
    RTR->>SVC: Calls service method(db, ...)
    SVC->>PG: Parameterized SQL / Aggregation
    alt Query succeeds
        PG-->>SVC: Result set / RETURNING row
        SVC->>PG: COMMIT (for write ops)
        SVC-->>RTR: Domain result
    else Constraint / DB error
        PG-->>SVC: Exception
        SVC->>PG: ROLLBACK transaction
        SVC-->>RTR: Raises error -> Global handler (sanitized JSON)
    end
    DEP->>POOL: Close session & return connection to pool
```

### 9.2 Read & Aggregation Strategy
- **Filtered List (`GET /api/v1/expenses`):** Executes two lightweight queries sharing the exact same `WHERE` clause filter builder:
  1. `SELECT COUNT(*), COALESCE(SUM(amount), 0) FROM expenses WHERE ...` (returns exact `total` and `total_amount`)
  2. `SELECT ... FROM expenses WHERE ... ORDER BY <allowlisted_col> <dir>, created_at DESC, id DESC LIMIT :page_size OFFSET :offset`
- **Dashboard Summary:** Single aggregated query using PostgreSQL `FILTER (WHERE ...)` clauses computes `total_expenses`, `current_month_expenses`, `previous_month_expenses`, `today_expenses`, and `total_transaction_count` in **one database round trip**.
- **Category Breakdown:** `SELECT category, SUM(amount), COUNT(*) FROM expenses WHERE ... GROUP BY category ORDER BY sum DESC, category ASC`.
- **Monthly Trends:** Uses `DATE_TRUNC('month', expense_date)` grouped by month for the target range, then maps results onto a contiguous calendar list generated in Python (`months` length `1..24`) so empty months return `"0.00"` with count `0`.

### 9.3 Alembic Migration Execution Flow
- **Local Development:** Developer runs `alembic upgrade head` against local or containerized PostgreSQL.
- **Docker Compose Startup:** Backend startup entrypoint waits for PostgreSQL readiness (backed by Compose `service_healthy`), runs `alembic upgrade head`, and then `exec`s Uvicorn. If migrations fail, the container exits loudly rather than serving traffic against a stale schema.
- **Reversibility:** Every migration implements both `upgrade()` and `downgrade()`, verified in CI.

---

## 10. Docker Container Architecture

### 10.1 Container Inventory (`docker-compose.yml`)

| Service | Container Name (logical) | Image / Build Context | Base Image | Ports | User | Health Check | Depends On |
|---|---|---|---|---|---|---|---|
| `db` | `ledgerflow-db` | Official PostgreSQL | `postgres:16-alpine` | Internal `5432` (optional local-only bind `127.0.0.1:5432:5432`) | `postgres` | `pg_isready -U $POSTGRES_USER -d $POSTGRES_DB` | — |
| `backend` | `ledgerflow-backend` | `./backend/Dockerfile` | `python:3.12-slim` (multi-stage) | Internal `8000` (not exposed publicly in prod Compose) | Non-root `appuser` | Python/curl HTTP check on `http://127.0.0.1:8000/api/v1/health` | `db` (`service_healthy`) |
| `frontend` | `ledgerflow-frontend` | `./frontend/Dockerfile` | `nginx:1.27-alpine` | Host `${FRONTEND_PORT:-8080}:80` | `nginx` (or unprivileged) | `wget -qO- http://127.0.0.1/healthz` (static Nginx check) | `backend` (`service_healthy`) |

### 10.2 Backend Image Design (`backend/Dockerfile` Blueprint)
- **Stage 1 — Builder:** Starts from `python:3.12-slim`, installs Python dependencies into a virtual environment (`/opt/venv`) leveraging layer caching (copy dependency manifest before copying app source).
- **Stage 2 — Runtime:** Clean `python:3.12-slim` image copying only `/opt/venv`, `app/`, `alembic/`, and `alembic.ini`. No compilers, build headers, or test dependencies in the final image.
- **Runtime Hygiene:** Runs as dedicated non-root UID/GID (`appuser`), sets `PYTHONDONTWRITEBYTECODE=1` and `PYTHONUNBUFFERED=1`, runs `alembic upgrade head` followed by `uvicorn app.main:app --host 0.0.0.0 --port 8000` via an entrypoint script.

### 10.3 Frontend Image Design (`frontend/Dockerfile` Blueprint)
- Built from `nginx:1.27-alpine` for minimal footprint and attack surface.
- Copies static assets (`index.html`, `css/`, `js/`, `vendor/`) into `/usr/share/nginx/html/`.
- Replaces default site config with custom `nginx/default.conf` configuring:
  - Gzip compression for HTML, CSS, JS, JSON, SVG
  - Static cache headers (`immutable` / long TTL for versioned vendor assets, short/no-cache for `index.html`)
  - Security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, baseline `Content-Security-Policy`)
  - Lightweight `/healthz` endpoint returning `200 ok` for Compose health checks
  - Reverse proxy rule for `/api/v1/` forwarding to `http://backend:8000/api/v1/` with `Host`, `X-Real-IP`, `X-Forwarded-For`, `X-Forwarded-Proto`, and `X-Request-ID` headers preserved.

### 10.4 Startup & Dependency Ordering
```mermaid
flowchart LR
    DB["1. db starts"] --> DBH["db healthcheck: pg_isready OK"]
    DBH --> MIG["2. backend runs alembic upgrade head"]
    MIG --> API["backend starts Uvicorn (:8000)"]
    API --> APIH["backend healthcheck: /api/v1/health 200"]
    APIH --> FE["3. frontend Nginx starts (:8080 -> :80)"]
```

---

## 11. Docker Networking Explanation

All three containers join a single user-defined Docker **bridge network** (`ledgerflow-net`):

```mermaid
flowchart TB
    HostNet["Host Machine Browser / Tools"]
    subgraph Bridge["Bridge Network: ledgerflow-net (Private DNS)"]
        FE["frontend (DNS: frontend:80)"]
        BE["backend (DNS: backend:8000)"]
        DB["db (DNS: db:5432)"]
    end

    HostNet -->|"Published port ${FRONTEND_PORT:-8080}:80"| FE
    HostNet -.->|"Optional dev only: 127.0.0.1:5432:5432"| DB
    FE -->|"Internal HTTP: http://backend:8000/api/v1/*"| BE
    BE -->|"Internal TCP: db:5432"| DB
```

### Key Networking Properties
- **Embedded Docker DNS:** Containers resolve each other by Compose service name (`backend`, `db`), never by ephemeral container IP addresses.
- **Network Isolation:** Only the `frontend` Nginx port is exposed to the host by default. Neither FastAPI (`8000`) nor PostgreSQL (`5432`) is directly reachable from external networks.
- **Same-Origin Benefits:** Because the browser sends both UI page requests and `/api/v1/*` API calls to `http://localhost:8080`, there are no cross-origin preflight (`OPTIONS`) requests in containerized execution.
- **Local DB Debugging:** Developers who want to inspect PostgreSQL from a host GUI (e.g., DBeaver/pgAdmin) can use an optional Compose override mapping `127.0.0.1:5432:5432` (bound strictly to loopback, never `0.0.0.0`).
- **Local vs. Container Hostname:** When running FastAPI directly on the host machine, `POSTGRES_HOST=localhost` connects to local or port-forwarded PostgreSQL; inside Docker Compose, `POSTGRES_HOST=db` connects over `ledgerflow-net`.

---

## 12. Database Persistence Strategy

### 12.1 Named Docker Volume
PostgreSQL data directory (`/var/lib/postgresql/data`) is mounted to a **named Docker volume** (`postgres_data`).

| Operation | Effect on `postgres_data` Volume | Data Preserved? |
|---|---|---|
| `docker compose restart db` | Reuses existing volume | **Yes** |
| `docker compose down` | Stops & removes containers/network; keeps named volumes | **Yes** |
| `docker compose up --build` | Rebuilds app images; attaches existing volume | **Yes** |
| `docker compose down -v` | Explicitly deletes named volumes | **No** (use only for intentional clean wipe) |

### 12.2 Backup & Recovery Strategy
- **Logical Backups:** Standard `pg_dump` executed against the running `db` container produces portable, version-independent `.sql` or custom-format dumps (`.dump`).
- **Restore Verification:** Dumps restore cleanly via `pg_restore` / `psql` into an empty PostgreSQL 16 database.
- **Schema Evolution Safety:** Before applying destructive Alembic migrations in future versions, take a `pg_dump` snapshot.
- **Production Readiness Note (v2.x):** Move to scheduled automated backups stored off-host (e.g., S3-compatible bucket) or managed PostgreSQL.

---

## 13. CI/CD Pipeline Architecture

Automation is implemented via **GitHub Actions** (`.github/workflows/docker-publish.yml`) and publishes verified container images to **Docker Hub**. All image builds happen exclusively in the cloud (no local `docker build`).

### 13.1 Pipeline Flow Diagram

```mermaid
flowchart LR
    Trigger["Event: Pull Request / Push to main / Tag v*.*.*"]

    subgraph CI["CI Stage (Always Runs)"]
        Lint["Job 1: Code Quality (ruff check + format --check)"]
        Test["Job 2: Backend Tests (pytest + PostgreSQL 16 service)"]
        Mig["Job 2b: Alembic Upgrade Head & Downgrade Check"]
        Lint --> Build
        Test --> Build
        Mig --> Build
    end

    subgraph BuildStage["Build Stage"]
        Build["Job 3: Docker Build (backend & frontend images via Buildx)"]
    end

    subgraph CD["CD Stage (main branch & v* tags only)"]
        Auth["Login to Docker Hub (GitHub Secrets)"]
        Push["Push Tagged Images to Docker Hub"]
        Auth --> Push
    end

    Trigger --> Lint
    Trigger --> Test
    Test --> Mig
    Build -->|"PR only: build check, no push"| DonePR["PR Status Green"]
    Build -->|"main / v* tag"| Auth
```

### 13.2 Job Breakdown
1. **Lint & Format (`ruff`):** Enforces code style, import sorting, and catches common Python bugs fast.
2. **Backend Tests & Migration Verification:**
   - Spins up an ephemeral **PostgreSQL 16 GitHub Actions service container** (matching production engine instead of SQLite).
   - Runs `alembic upgrade head`, verifies clean schema state, tests `downgrade` + re-`upgrade` reversibility.
   - Runs `pytest` covering CRUD, validation rules, `NUMERIC` precision, timezone edges, SQL wildcard escaping, combined filters, pagination boundaries, and dashboard aggregations.
3. **Docker Build Check (Buildx):**
   - Builds both `backend` and `frontend` images using Docker layer caching (`type=gha`) to keep CI fast.
   - Pull Requests verify builds succeed **without** pushing to Docker Hub.
4. **Automated Image Publishing (CD):**
   - Triggered **only** on pushes to `main` or semantic version tags (`v*.*.*`).
   - Authenticates to Docker Hub via **GitHub Repository Secrets** (`DOCKERHUB_USERNAME`, `DOCKERHUB_TOKEN`).
   - Publishes both `<username>/ledgerflow-backend` and `<username>/ledgerflow-frontend`.

### 13.3 Docker Image Tagging Strategy
| Git Event | Tags Published | Purpose |
|---|---|---|
| Push to `main` | `:sha-<short_commit>`, `:latest` | Immutable audit traceability + rolling latest build |
| Release tag `v1.0.0` | `:v1.0.0`, `:1.0`, `:sha-<short_commit>`, `:latest` | Pinned reproducible releases for rollbacks and deployments |
| Pull Request | *(not pushed)* | Build verification only |

> **Security Rule:** Never use personal account passwords in GitHub Secrets—always use a scoped **Docker Hub Access Token** with minimal required permissions.

---

## 14. Environment Configuration

All configuration is strictly injected via environment variables with **zero hardcoded secrets** in code, Dockerfiles, or Compose YAML.

| Variable | Default / Example | Required | Consumed By | Notes |
|---|---|---|---|---|
| `POSTGRES_USER` | `expense_user` | Yes | `db`, `backend` | PostgreSQL role |
| `POSTGRES_PASSWORD` | `change_me_local_only` | Yes | `db`, `backend` | Never commit real value; override in `.env` / prod |
| `POSTGRES_DB` | `expense_tracker` | Yes | `db`, `backend` | Database name |
| `POSTGRES_HOST` | `db` (Compose) / `localhost` (local) | Yes | `backend`, `alembic` | Hostname resolved via Docker DNS or loopback |
| `POSTGRES_PORT` | `5432` | Yes | `backend`, `alembic` | PostgreSQL TCP port |
| `DATABASE_URL` | `postgresql+psycopg://...` | Yes | `backend`, `alembic` | Full SQLAlchemy connection URI (or assembled safely from parts) |
| `APP_ENV` | `development` | No | `backend` | `development` \| `staging` \| `production` (controls OpenAPI docs & log format) |
| `APP_TIMEZONE` | `UTC` | No | `backend` | Validated IANA timezone for `today` & `current_month` calculations |
| `DEFAULT_CURRENCY` | `USD` | No | `backend` | ISO 4217 code returned by summary & list endpoints |
| `LOG_LEVEL` | `INFO` | No | `backend` | `DEBUG` \| `INFO` \| `WARNING` \| `ERROR` |
| `CORS_ORIGINS` | `http://localhost:8080` | No | `backend` | Comma-separated allowlist for standalone non-Nginx dev |
| `FRONTEND_PORT` | `8080` | No | `docker-compose` | Host port mapped to Nginx `:80` |

### Configuration Governance
- `.env.example` is committed to Git with safe placeholders and inline comments.
- `.env` is listed in `.gitignore` and Docker `.dockerignore` files (never baked into container images!).
- Backend validates all settings at startup using Pydantic `BaseSettings`.

---

## 15. Security Considerations

| Threat / Area | Risk | Architectural Mitigation |
|---|---|---|
| **SQL Injection** | High | Exclusive use of SQLAlchemy ORM & parameterized queries; strict allowlist for `sort_by`/`sort_order`; explicit escaping of `%`, `_`, `\` in `ILIKE` search |
| **Cross-Site Scripting (XSS)** | High | Frontend renders all untrusted strings (`description`) via `textContent` / safe DOM builders—never `innerHTML`; baseline Nginx CSP header |
| **Secret Exposure** | High | `.env` excluded via `.gitignore` and `.dockerignore`; GitHub Secrets used for Docker Hub auth; no secrets logged |
| **Numeric / Financial Tampering** | High | Strict server-side `Decimal` validation (`> 0`, `<= 999999999.99`, max 2 decimals), DB `CHECK` constraints, fixed 2-decimal string serialization |
| **Container Privilege Escalation** | Medium | Backend runs as non-root `appuser`; minimal `slim`/`alpine` base images; multi-stage build omits compilers/build tools |
| **Unnecessary Port Exposure** | Medium | `backend:8000` and `db:5432` stay internal to `ledgerflow-net`; only Nginx port is published by default |
| **Information Disclosure** | Medium | Sanitized `500` error envelope hides stack traces, SQL, and connection strings; internal tracebacks logged with `request_id` only; OpenAPI docs toggleable off in `production` |
| **Missing HTTP Security Headers** | Medium | Nginx sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, and `Content-Security-Policy` |
| **Future Auth Readiness** | Low (v1) | v1 is single-user local/self-hosted by design (no login per PRD scope); UUID PKs avoid ID enumeration when adding auth in v2.0 |

---

## 16. Technology Decisions and Reasoning

| Decision | Chosen Option | Alternatives Considered | Why Chosen |
|---|---|---|---|
| **Architecture Style** | Modular Monolith | Microservices | Matches single-user MVP scope; avoids distributed transactions, network overhead, and operational bloat while keeping clean internal module boundaries |
| **Frontend Stack** | HTML5, CSS3, Vanilla JS (ES Modules) | React, Vue, Next.js | Zero build step, tiny Nginx container image, deep fundamentals mastery, and complete control over design tokens and DOM security |
| **Web Server / Proxy** | Nginx (`alpine`) | Serving static files directly from FastAPI | Proper separation of static serving vs. app execution, gzip/cache/security headers, same-origin `/api/v1` reverse proxying, real DevOps experience |
| **Backend Framework** | FastAPI + Pydantic v2 | Flask, Django | High performance, native type-safe validation, automatic OpenAPI 3.x docs, clean dependency injection (`Depends`) |
| **ORM & Migrations** | SQLAlchemy 2.x + Alembic | Raw SQL, Django ORM | Industry-standard Python persistence with explicit SQL control, safe parameterized queries, exact aggregations, and deterministic reversible migrations |
| **Database** | PostgreSQL 16 (`alpine`) | SQLite, MySQL | Production-grade ACID RDBMS with native `UUID`, `NUMERIC(12,2)`, `TIMESTAMPTZ`, `CHECK`, `DATE_TRUNC`, and strong Docker ecosystem |
| **Primary Key Type** | `UUID` (v4 / `gen_random_uuid()`) | Auto-increment `INTEGER` | Prevents sequential ID enumeration, simplifies future multi-user sync, aligns with modern fintech APIs |
| **Money Type** | `NUMERIC(12, 2)` + `Decimal` + JSON string | `FLOAT` / `DOUBLE` / JS `Number` | Eliminates IEEE-754 rounding bugs (e.g., `0.1 + 0.2 != 0.3`) across database, backend, and frontend |
| **Category Storage** | `VARCHAR(32)` + named `CHECK` | Native Postgres `ENUM` | Same domain safety as `ENUM` while keeping future Alembic migrations simpler, reversible, and lock-minimal |
| **CI/CD & Registry** | GitHub Actions + Docker Hub | Manual local builds, Jenkins | Tight GitHub integration, zero server maintenance, built-in service containers for real PostgreSQL testing, standard public/private registry workflow |

---

## Alignment Check with `PRD.md`
- Stack matches PRD verbatim (HTML/CSS/Vanilla JS, Nginx, Python/FastAPI/SQLAlchemy/Pydantic, PostgreSQL/Alembic, Docker/Compose/GitHub Actions/Docker Hub).
- All 10 `/api/v1` endpoints, uniform error envelope, HTTP status codes, and exact validation rules match PRD Section 9.
- `expenses` table schema, 8 canonical categories, constraints, `NUMERIC(12,2)` precision, `expense_date`, UTC timestamps, and indexes match PRD Section 10.
- All 12 environment variables match PRD Appendix A.
- Explicit v1 out-of-scope boundaries (no auth, no bank/payment integrations, no AI, no microservices) are respected while keeping a clear upgrade path for `v1.1`–`v2.0`.
