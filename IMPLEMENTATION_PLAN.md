# Implementation Plan & Engineering Roadmap

**Product Name:** LedgerFlow — Personal Expense Tracker (working title)  
**Document Version:** 1.0.0  
**Target Release:** v1.0.0 (MVP)  
**Aligned With:** [PRD.md](PRD.md) (v1.0.0) · [SYSTEM_ARCHITECTURE.md](SYSTEM_ARCHITECTURE.md) (v1.0.0)  
**Execution Strategy:** 11 sequential, independently testable phases  
**Last Updated:** 2026-12-23

---

## Ground Rules & Development Discipline

Before starting Phase 1, commit to these non-negotiable working rules:

1. **One phase at a time:** Never implement multiple phases in a single batch. Finish, test, verify, and commit before moving forward.
2. **Never skip testing:** Every phase ends with an explicit verification procedure. Broken tests or console errors block progression.
3. **No unnecessary libraries:** Stick strictly to the agreed stack (HTML5/CSS3/Vanilla JS, self-hosted Chart.js, FastAPI, Pydantic v2, SQLAlchemy 2.x, `psycopg`, Alembic, PostgreSQL 16, Nginx, Docker, Compose, GitHub Actions, Docker Hub, `ruff`, `pytest`).
4. **Follow the architecture docs:** Use the exact field names (`id`, `description`, `amount`, `category`, `expense_date`, `created_at`, `updated_at`), `/api/v1/*` routes, uniform error envelope, and 8 canonical categories defined in `PRD.md` and `SYSTEM_ARCHITECTURE.md`.
5. **Zero hardcoded secrets:** Commit `.env.example` only; keep `.env` in `.gitignore` and `.dockerignore` from Day 1.
6. **Commit at every milestone:** Use clean Conventional Commit messages so Git history becomes a clear learning log.

---

## Roadmap Overview

```mermaid
flowchart LR
    P1["P1: Init & Structure"] --> P2["P2: Frontend UI (Mock)"]
    P2 --> P3["P3: FastAPI Backend"]
    P3 --> P4["P4: PostgreSQL + Alembic"]
    P4 --> P5["P5: FE-BE Integration"]
    P5 --> P6["P6: Backend Docker"]
    P6 --> P7["P7: Frontend Docker + Nginx"]
    P7 --> P8["P8: Docker Compose"]
    P8 --> P9["P9: Docker Hub"]
    P9 --> P10["P10: GitHub Actions CI/CD"]
    P10 --> P11["P11: Final Testing & Docs"]
```

| Phase | Name | Primary Layer | Core Deliverable | Gate Check |
|---|---|---|---|---|
| **1** | Project Initialization & Folder Structure | Workspace / Git | Clean repo layout, `.gitignore`, `.env.example`, Python env | Tree matches architecture; no secrets tracked |
| **2** | Frontend UI Development (Mock Data) | Frontend | Fintech dashboard, expenses table/cards, modals, filters, charts | Responsive at 360px/768px/1440px, 0 console errors |
| **3** | FastAPI Backend Development | Backend | App factory, config, models, schemas, services, `/api/v1` APIs, error envelope | `/docs` loads; unit/API validation tests pass |
| **4** | PostgreSQL Integration | Database | PostgreSQL 16 DB, Alembic migration `0001`, real persistence, DB tests | `upgrade`/`downgrade`/`upgrade` + `pytest` pass |
| **5** | Frontend–Backend Integration | Full-Stack | Replace mock layer with live REST calls, 5 UI states, full CRUD sync | End-to-end browser CRUD & filters persist across refresh |
| **6** | Backend Dockerization | DevOps (BE) | Multi-stage non-root `backend/Dockerfile`, `.dockerignore` | Container runs, passes `/api/v1/health` against DB |
| **7** | Frontend Dockerization | DevOps (FE) | `frontend/Dockerfile`, `nginx/default.conf`, reverse proxy & headers | Static UI served + `/api/v1/*` proxied cleanly |
| **8** | Docker Compose | DevOps (Stack) | `docker-compose.yml`, `ledgerflow-net`, `postgres_data`, health checks | Fresh `docker compose up --build` healthy end-to-end |
| **9** | Docker Hub | Registry | Tagged images pushed to Docker Hub & pulled in clean environment | Pulled images run without local build context |
| **10** | GitHub Actions CI/CD | Automation | `.github/workflows/docker-publish.yml` (lint, PG tests, Alembic, build, push) | Green pipeline on PR & automated push on `main` |
| **11** | Final Testing & Documentation | QA / Docs | E2E verification, restart/persistence drills, clean deploy sim, `README.md` | All PRD Acceptance Criteria (`AC-01`–`AC-10`) signed off |

> **Architectural Decision — Why Frontend Mock UI (Phase 2) Before Backend (Phase 3)?**  
> Building the UI against a clean mock adapter (`mockData.js` mirroring exact `PRD.md` JSON schemas) lets you polish the visual fintech dashboard early and validates that every field, KPI, and filter contract makes real UX sense before locking down backend queries. In Phase 5, swapping the mock adapter for `api.js` is seamless because both obey the exact same JSON shapes.

---

## Phase 1: Project Initialization and Folder Structure

### 1. Objective
Establish the clean, architecture-aligned repository skeleton, Git hygiene, secret-safe environment template, and Python tooling baseline before writing any UI or API code.

### 2. Tasks
- Initialize Git repository (if not already initialized) with `main` branch.
- Create the folder hierarchy defined in `SYSTEM_ARCHITECTURE.md` Section 1.2 (`backend/`, `frontend/`, `.github/workflows/`).
- Create `.gitignore` excluding `.env`, Python virtualenvs (`venv/`, `.venv/`), `__pycache__/`, `.pytest_cache/`, `.ruff_cache/`, OS files, and editor noise.
- Create `.env.example` containing all 12 placeholder environment variables from `PRD.md` Appendix A (no real passwords).
- Copy `.env.example` to local `.env` (untracked) for future phases.
- Set up Python 3.12 virtual environment in `backend/.venv` and define `backend/pyproject.toml` dependencies (`fastapi`, `uvicorn[standard]`, `sqlalchemy`, `psycopg[binary]`, `pydantic`, `pydantic-settings`, `alembic`, `tzdata`) plus dev tools (`pytest`, `httpx`, `ruff`).
- Verify `ruff` and `pytest` commands work inside the virtual environment.

### 3. Files to Create or Modify
- `.gitignore`
- `.env.example`
- `backend/pyproject.toml`
- Empty directory scaffolding matching `SYSTEM_ARCHITECTURE.md`:
  - `backend/app/core/`, `backend/app/db/`, `backend/app/models/`, `backend/app/schemas/`, `backend/app/services/`, `backend/app/api/v1/endpoints/`
  - `backend/alembic/versions/`
  - `backend/tests/`
  - `frontend/css/`, `frontend/js/utils/`, `frontend/js/components/`, `frontend/nginx/`, `frontend/vendor/`
  - `.github/workflows/`

### 4. Concepts I Must Understand
- Why separating `backend/` and `frontend/` makes Dockerization and Nginx proxying clean.
- Difference between `.env.example` (committed contract) and `.env` (ignored local secrets).
- Python virtual environments (`.venv`) and why isolating project dependencies matters.
- Semantic structure of `pyproject.toml` vs. legacy `requirements.txt`.
- Conventional Commits format (`chore:`, `feat:`, `fix:`, `docs:`, `ci:`).

### 5. Expected Output
- Clean, reproducible directory structure matching `SYSTEM_ARCHITECTURE.md`.
- Working Python virtual environment with locked/installed dependencies.
- `git status` confirms `.env` and `.venv/` are ignored.

### 6. Testing Procedure
1. Run `git status` to verify `.env` and `backend/.venv` are NOT tracked.
2. Inspect folder tree and compare against `SYSTEM_ARCHITECTURE.md` Section 1.2.
3. Inside `backend/.venv`, verify installed versions of Python (3.12+), FastAPI, SQLAlchemy (2.x), Pydantic (v2), Alembic, `ruff`, and `pytest`.
4. Confirm `.env.example` contains all 12 documented variable keys with placeholder values only.

### 7. Completion Criteria
- Directory tree matches `SYSTEM_ARCHITECTURE.md`.
- `.gitignore` and `.env.example` are in place and accurate.
- Python virtualenv runs `ruff --version` and `pytest --version` without error.
- Only `PRD.md`, `SYSTEM_ARCHITECTURE.md`, `IMPLEMENTATION_PLAN.md`, and scaffold/config files exist.

### 8. Common Errors and Debugging Tips
- **Tracking `.env` accidentally:** Always create `.gitignore` *before* staging files. If staged accidentally, run `git rm --cached .env`.
- **Windows vs. Linux venv activation paths:** On Windows PowerShell use `.venv\Scripts\Activate.ps1`; on macOS/Linux use `source .venv/bin/activate`.
- **Missing `tzdata` on Windows:** Python's `zoneinfo.ZoneInfo` needs the `tzdata` package on Windows to recognize IANA timezones like `UTC` or `Asia/Kolkata`. Including it in `pyproject.toml` prevents confusing Phase 3 errors.

### 9. Git Commit Milestone
`chore(init): initialize project structure, env template, and python tooling`

---

## Phase 2: Frontend UI Development (Mock Data)

### 1. Objective
Build the complete, responsive, premium fintech UI using HTML5, CSS3, and Vanilla JavaScript (ES Modules) backed temporarily by realistic mock data that obeys the exact `PRD.md` JSON schemas.

### 2. Tasks
- Add self-hosted `frontend/vendor/chart.umd.min.js` (pinned Chart.js build — zero runtime CDN dependency).
- Implement CSS architecture (`tokens.css`, `base.css`, `layout.css`, `components.css`) using the PRD design tokens (palette, Inter/system font stack, `tabular-nums`, `4px` spacing scale, crisp 1px borders, soft shadows, subtle hover transitions, `prefers-reduced-motion`).
- Build semantic app shell (`index.html`) with desktop left sidebar (`240px`), slim top header (`64px`), mobile drawer/compact nav, hash router (`#/` and `#/expenses`), and accessible modal/toast containers.
- Create temporary mock data layer (`frontend/js/mockData.js`) matching the exact sample contracts in `PRD.md` Section 9 (including `"42.50"` string amounts, UUIDs, 8 categories, and zero-filled months).
- Build **Dashboard View** (`dashboard.js`, `charts.js`):
  - 4 KPI cards (`Total Expenses`, `This Month`, `Today`, `Transactions`)
  - Monthly Spending Trends bar chart with `6M` / `12M` toggle and interactive tooltips
  - Category-wise Breakdown donut chart + ordered legend with `This Month` / `All Time` toggle
  - Recent Transactions card (5 latest entries + `"View all expenses →"` link)
- Build **Expenses View** (`expensesTable.js`):
  - Filter toolbar: debounced (`300 ms`) search input, category dropdown, date presets (`All Time`, `Today`, `Last 7 Days`, `This Month`, `Last Month`), custom Start/End date inputs, Clear Filters button
  - Active filter summary bar (chips, matching count, filtered total)
  - Sortable table on desktop/tablet (`Created` hidden on tablet), automatically switching to stacked transaction cards on mobile (`< 768px`)
  - Pagination bar (`10`, `20`, `50` page sizes)
- Build **Modals & Feedback**:
  - Shared Add/Edit Expense modal (`expenseModal.js`) with inline validation (`validate.js`)
  - Delete Confirmation modal (`deleteModal.js`)
  - Optional Expense Detail drawer (`detailDrawer.js`)
  - Accessible live-region toast notifications (`toast.js`)
- Design and visually verify all 5 UI states: Loading skeletons, Populated, Empty (No Data), Empty (Filtered), and Error banner with Retry button.
- Ensure every user-supplied string (`description`) is rendered via safe DOM helpers (`textContent`, never raw `innerHTML`).

### 3. Files to Create or Modify
- `frontend/index.html`
- `frontend/vendor/chart.umd.min.js`
- `frontend/css/tokens.css`, `base.css`, `layout.css`, `components.css`
- `frontend/js/main.js`, `state.js`, `mockData.js` (temporary, removed in Phase 5)
- `frontend/js/utils/format.js`, `dom.js`, `validate.js`
- `frontend/js/components/dashboard.js`, `charts.js`, `expensesTable.js`, `expenseModal.js`, `deleteModal.js`, `detailDrawer.js`, `toast.js`

### 4. Concepts I Must Understand
- CSS Custom Properties (design tokens) and `font-variant-numeric: tabular-nums`.
- Responsive design with CSS Grid/Flexbox and mobile-first breakpoints (`<768px`, `768–1023px`, `>=1024px`).
- Native ES Modules (`type="module"`) and why browsers require an HTTP server (not `file://`).
- XSS prevention using `textContent` instead of `innerHTML` with dynamic data.
- Accessible modals (`role="dialog"`, `aria-modal="true"`, focus management, `Esc` key).
- Designing clean mock adapters so swapping to REST APIs in Phase 5 touches minimal code.

### 5. Expected Output
- A visually polished, modern fintech Expense Tracker UI running locally via a simple static HTTP server (e.g., `python -m http.server 5500`) using mock data.
- All views, charts, filters, sorting, pagination, modals, and 5 UI states function smoothly in-browser.

### 6. Testing Procedure
1. Serve `frontend/` locally via HTTP server and open in browser DevTools.
2. Verify **zero console errors or 404 asset requests** (confirm Chart.js loads locally without external CDN calls).
3. Test responsive viewports: `360px` (mobile), `768px` (tablet), `1024px`, and `1440px` (desktop) — verify zero horizontal page overflow.
4. Exercise every interactive flow against mock data: toggle `6M`/`12M`, toggle `This Month`/`All Time`, click a category legend item, combine search + category + date preset, sort columns, paginate, open Add/Edit/Delete modals, trigger inline validation errors (empty description, `0`, `-5`, `12.345`, future date).
5. Test XSS resilience by adding a mock expense titled `<img src=x onerror=alert(1)>` — confirm it renders as literal text.
6. Test keyboard navigation (`Tab`, `Enter`, `Esc` on modals) and verify readable contrast.
7. Temporarily toggle mock flags to inspect **Empty (No Data)**, **Empty (Filtered)**, **Loading Skeleton**, and **Error Banner** states.

### 7. Completion Criteria
- Dashboard looks refined and fintech-grade (not generic CRUD).
- All PRD UI/UX sections (Section 11) and 5 UI states are implemented and verified.
- Zero console errors, zero horizontal overflow across viewports, and zero raw `innerHTML` XSS risks.

### 8. Common Errors and Debugging Tips
- **ES Module CORS error on `file://`:** Always serve `frontend/` over HTTP (`python -m http.server 5500` or VS Code Live Server), never double-click `index.html`.
- **Chart.js canvas reuse crash (`Canvas is already in use`):** Always call `.destroy()` on an existing chart instance before re-rendering on toggle/resize.
- **Mobile horizontal scroll:** Check wide tables or long unbroken descriptions — add `min-width: 0` on flex/grid children and `overflow-wrap: anywhere` on card text.
- **Sticky tooltip/focus glitches:** Ensure modal close restores focus to the trigger button.

### 9. Git Commit Milestone
`feat(frontend): build responsive fintech dashboard UI with mock data`

---

## Phase 3: FastAPI Backend Development

### 1. Objective
Implement the complete modular FastAPI backend—configuration, canonical constants, database session wiring, SQLAlchemy ORM model, Pydantic v2 schemas, service-layer business logic, all 10 `/api/v1` REST endpoints, and the uniform error envelope—following `SYSTEM_ARCHITECTURE.md` Section 5 & Section 7.

> **Scope Note for Phase 3:** Wire SQLAlchemy and Alembic configuration cleanly to read `DATABASE_URL` from `.env`, and implement full service queries using PostgreSQL-compatible SQLAlchemy 2.x constructs. Real PostgreSQL database creation, migration execution, and full DB persistence tests are verified in **Phase 4** (do **not** swap in SQLite for tests—keep schema parity with PostgreSQL).

### 2. Tasks
- Build `core/config.py` using `pydantic-settings` to parse and validate all env vars (including validating `APP_TIMEZONE` via `ZoneInfo`).
- Build `core/constants.py` holding the 8 canonical categories and their metadata (`icon`, `color`, `bg_color`).
- Build `core/logging.py` (structured logs + `X-Request-ID` propagation).
- Build `core/exceptions.py` defining domain exceptions (`ExpenseNotFoundError`, `InvalidDateRangeError`, `DatabaseUnavailableError`) and global FastAPI handlers formatting **all** errors (including Pydantic `RequestValidationError`) into the uniform PRD error envelope.
- Build `db/base.py` (DeclarativeBase + deterministic `MetaData` naming conventions) and `db/session.py` (pooled Engine with `pool_pre_ping=True`, `SessionLocal`, `get_db()` dependency).
- Build `models/expense.py` defining the `Expense` ORM model matching `SYSTEM_ARCHITECTURE.md` Section 8.2 (named `CHECK` constraints, composite indexes, `UUID`, `NUMERIC(12, 2)`, UTC `TIMESTAMPTZ`).
- Build `schemas/*` (`common.py`, `category.py`, `dashboard.py`, `expense.py`):
  - Input validators: trimmed description `1..255`, finite `Decimal` amount `> 0.00` & `<= 999999999.99` & `<= 2` decimals (reject booleans), exact category enum, date `>= 2000-01-01` & `<= today` in `APP_TIMEZONE`.
  - Output serializers: `Decimal` as fixed 2-decimal string (`"42.50"`), UTC timestamps with `Z` suffix.
- Build `services/expense_service.py` (CRUD, combined `AND` filters, `%`/`_`/`\`-escaped `ILIKE` search, allowlisted sorting with deterministic tie-breaker, pagination, filtered `SUM`/`COUNT`).
- Build `services/dashboard_service.py` (single-query `FILTER (WHERE ...)` KPI summary, category breakdown with `%`, contiguous `1..24` month trends zero-filling missing months).
- Build `api/v1/endpoints/*` (`health.py`, `categories.py`, `dashboard.py`, `expenses.py`) and aggregate them in `api/v1/router.py`.
- Wire `app/main.py` with middleware (`X-Request-ID`, structured access logging, `CORS_ORIGINS`), exception handlers, env-toggleable OpenAPI docs, and `/api/v1` router.
- Write unit tests for pure validation logic, schema serialization, timezone date math, wildcard escaping, and error envelope formatting (no DB needed yet).

### 3. Files to Create or Modify
- `backend/app/main.py`
- `backend/app/core/config.py`, `constants.py`, `exceptions.py`, `logging.py`
- `backend/app/db/base.py`, `session.py`
- `backend/app/models/expense.py`
- `backend/app/schemas/common.py`, `category.py`, `dashboard.py`, `expense.py`
- `backend/app/services/expense_service.py`, `dashboard_service.py`
- `backend/app/api/v1/router.py`
- `backend/app/api/v1/endpoints/health.py`, `categories.py`, `dashboard.py`, `expenses.py`
- `backend/tests/test_schemas_unit.py` (or unit tests matching validation/categories)

### 4. Concepts I Must Understand
- Layered architecture: Router vs. Schema vs. Service vs. Model separation.
- FastAPI Dependency Injection (`Depends(get_db)`).
- Pydantic v2 validators (`field_validator`), serializers (`field_serializer`), and `pydantic-settings`.
- Why `Decimal` + JSON string serialization prevents floating-point rounding bugs.
- Global exception handlers for consistent API error contracts.
- SQL `LIKE`/`ILIKE` wildcard escaping and why `sort_by` must use a strict allowlist.

### 5. Expected Output
- Clean, lint-passing FastAPI application starting via `uvicorn app.main:app --reload`.
- `/docs` renders all 10 `/api/v1` endpoints with accurate request/response schemas.
- `/api/v1/categories` returns the 8 canonical categories immediately.
- Validation failures and malformed UUIDs return the uniform error envelope (`422`).
- Unit tests for schemas, categories, and error formatting pass.

### 6. Testing Procedure
1. Run `ruff check .` and `ruff format --check .` in `backend/`.
2. Run `pytest` for unit tests (schema rules, Decimal string formatting, date limits, invalid categories, error envelope).
3. Start `uvicorn app.main:app --reload --port 8000`.
4. Open `http://localhost:8000/docs` and inspect all 10 endpoint contracts.
5. Call `GET /api/v1/categories` → confirm `200` and 8 categories with hex tokens.
6. Send invalid payloads to `POST /api/v1/expenses` (e.g., `amount: -5`, `amount: 12.345`, `description: "   "`, `category: "Crypto"`, future `expense_date`) → confirm `422` using the uniform `error` envelope with `request_id` header.
7. Call `GET /api/v1/expenses/not-a-uuid` → confirm `422 VALIDATION_ERROR`.
8. Call `GET /api/v1/health` (without DB running yet) → confirm clean `503 DATABASE_UNAVAILABLE` envelope (no traceback leak!).

### 7. Completion Criteria
- All 10 endpoints are implemented and documented in OpenAPI `/docs`.
- Zero `Base.metadata.create_all()` calls exist anywhere in runtime code.
- `ruff` passes with zero errors and unit tests pass.
- Error responses strictly match the PRD error envelope.

### 8. Common Errors and Debugging Tips
- **Pydantic v2 returns `list` on `RequestValidationError`:** Remember to register a custom handler converting Pydantic's default `detail` array into `{ error: { code, message, details, request_id } }`.
- **Boolean passed as amount (`true`):** In Python, `isinstance(True, int)` is `True`. Explicitly reject `bool` in your `amount` validator.
- **Naive vs. aware datetimes:** Always use `datetime.now(timezone.utc)` and `datetime.now(ZoneInfo(settings.APP_TIMEZONE)).date()`.
- **Circular imports between `models` and `db/base.py`:** Keep `Base` isolated in `db/base.py` and import models inside `alembic/env.py`.

### 9. Git Commit Milestone
`feat(backend): implement FastAPI app, schemas, models, services, and v1 API`

---

## Phase 4: PostgreSQL Integration

### 1. Objective
Connect FastAPI to a real PostgreSQL 16 database, create and verify reversible Alembic migrations, validate all CRUD/aggregation queries end-to-end against PostgreSQL, and build a thorough `pytest` integration test suite.

### 2. Tasks
- Start a local PostgreSQL 16 instance (installed locally **or** via a quick standalone Docker container for dev: port `127.0.0.1:5432`) and create the database/user matching `.env`.
- Configure `backend/alembic.ini` and `backend/alembic/env.py` to read `DATABASE_URL` dynamically from `core/config.py` (never hardcoded in `alembic.ini`) and target `Base.metadata`.
- Generate and carefully review initial migration `0001_create_expenses_table.py`:
  - `expenses` table with `UUID` PK (`gen_random_uuid()`), `VARCHAR(255)`, `NUMERIC(12, 2)`, `VARCHAR(32)`, `DATE`, `TIMESTAMPTZ` columns
  - All 4 named `CHECK` constraints
  - Both composite indexes (`ix_expenses_date_created`, `ix_expenses_category_date`)
  - Clean `downgrade()` dropping the table
- Execute migration cycle: `alembic upgrade head` → inspect schema in `psql` → `alembic downgrade base` → `alembic upgrade head`.
- Optionally add a small, **dev-only**, idempotent seed script (`backend/scripts/seed_dev.py`) for realistic dashboard visualization (never auto-run in production).
- Build `backend/tests/conftest.py` using a dedicated PostgreSQL test database (or rolled-back transactions per test) and FastAPI `TestClient`.
- Write full integration tests:
  - `test_health.py` (`200 healthy` with live DB)
  - `test_categories.py`
  - `test_expenses.py` (CRUD lifecycle, `404`, `422`, exact `0.10 + 0.20 = 0.30`, combined `AND` filters, `start_date > end_date` → `400`, SQL wildcard `%`/`_`/`\` escaping, XSS string round-trip, unicode/emoji, sorting tie-breakers, pagination boundary, `updated_at` changes while `created_at` stays immutable)
  - `test_dashboard.py` (empty DB zero states, KPI math across today/this month/prev month/older, category breakdown `%` & period override, contiguous 6/12-month trend zero-filling, leap year / year rollover edge cases).

### 3. Files to Create or Modify
- `backend/alembic.ini`
- `backend/alembic/env.py`
- `backend/alembic/versions/0001_create_expenses_table.py`
- `backend/tests/conftest.py`, `test_health.py`, `test_categories.py`, `test_expenses.py`, `test_dashboard.py`
- *(Optional dev utility)* `backend/scripts/seed_dev.py`

### 4. Concepts I Must Understand
- Alembic revision lifecycle (`revision --autogenerate`, `upgrade head`, `downgrade`, `current`, `history`).
- Why testing against real PostgreSQL beats SQLite (parity on `UUID`, `NUMERIC`, `CHECK`, `DATE_TRUNC`, `TIMESTAMPTZ`).
- Transaction rollback isolation in `pytest` fixtures for fast, independent tests.
- Verifying DB constraints directly (defense in depth alongside Pydantic validation).

### 5. Expected Output
- Live PostgreSQL 16 database migrated cleanly via Alembic.
- All 10 `/api/v1` endpoints persist, query, and aggregate real data reliably.
- Complete `pytest` suite passes cleanly against PostgreSQL.

### 6. Testing Procedure
1. Verify `alembic upgrade head`, then `psql` `\d expenses` to confirm exact columns, types, PK, named `CHECK` constraints, and indexes.
2. Verify reversibility: `alembic downgrade base` → confirm table dropped → `alembic upgrade head` → confirm recreated cleanly.
3. Run `pytest -v` in `backend/` → verify 100% pass rate.
4. Manually exercise full CRUD + dashboard aggregations via `/docs` (Swagger UI), verifying exact decimal arithmetic and `204` delete.
5. Verify `GET /api/v1/health` returns `200 OK` with `"database": "connected"`.
6. Restart PostgreSQL and verify manually created expense persists.

### 7. Completion Criteria
- Schema is created solely by Alembic migrations (reversible & deterministic).
- All PRD Functional Requirements (`FR-DASH-*`, `FR-EXP-*`, `FR-FLT-*`, `FR-CAT-*`) pass API-level integration tests against PostgreSQL.
- `ruff` and `pytest` both pass with zero failures.

### 8. Common Errors and Debugging Tips
- **`gen_random_uuid()` not found:** Ensure PostgreSQL 13+ (we use **16**, where it is built-in without needing `pgcrypto`).
- **Alembic autogenerate misses `CHECK` constraints:** Always review generated migration scripts manually and add named `sa.CheckConstraint(...)` cleanly if needed.
- **Connection refused (`5432`):** Check PostgreSQL service is running, verify `POSTGRES_HOST=localhost` when running FastAPI on the host machine, and confirm password matches `.env`.
- **Stale test data polluting assertions:** Use a dedicated test DB and truncate/rollback between tests in `conftest.py`.

### 9. Git Commit Milestone
`feat(db): add PostgreSQL integration, Alembic migration, and pytest suite`

---

## Phase 5: Frontend–Backend Integration

### 1. Objective
Connect the Phase 2 frontend to the live Phase 3–4 FastAPI + PostgreSQL backend, remove mock data, implement real `fetch()` communication with proper loading/error/empty states, and verify every end-to-end user workflow in the browser.

### 2. Tasks
- Create `frontend/js/api.js` as the single HTTP gateway:
  - Dynamic API base URL (`window.__API_BASE_URL__` or default `/api/v1`; configurable for local standalone dev `http://localhost:8000/api/v1`).
  - Parses uniform error envelope into typed `ApiError` preserving `code`, `message`, `details[]`, and `request_id`.
  - Attaches `AbortController` support for cancelling superseded debounced search requests.
- Remove `frontend/js/mockData.js` and wire `main.js`, `dashboard.js`, `expensesTable.js`, `expenseModal.js`, `deleteModal.js`, and `detailDrawer.js` to live API calls.
- Load canonical categories dynamically from `GET /api/v1/categories` on app boot.
- Fire independent Dashboard fetches in parallel via `Promise.allSettled()` so one failing card shows an isolated Retry banner without breaking the whole view.
- Wire mutations (`POST`, `PUT`, `DELETE`) to:
  - Disable submit/confirm buttons while in flight (prevent double-submit)
  - Map backend `422` `error.details` directly under matching form fields without clearing user inputs
  - Handle `404` gracefully (e.g., deleted in another tab → toast + refresh)
  - Handle pagination boundary (deleting last row on page `N > 1` auto-navigates to page `N - 1`)
  - Refresh authoritative Dashboard KPIs, charts, and lists after every mutation
- Ensure currency formatting uses the server-returned `currency` value (`DEFAULT_CURRENCY`) and date picker `max` uses server `as_of_date`.

### 3. Files to Create or Modify
- Create: `frontend/js/api.js`
- Remove: `frontend/js/mockData.js`
- Modify: `frontend/js/main.js`, `state.js`, `utils/format.js`, `components/dashboard.js`, `components/charts.js`, `components/expensesTable.js`, `components/expenseModal.js`, `components/deleteModal.js`, `components/detailDrawer.js`

### 4. Concepts I Must Understand
- Browser `fetch()` API, HTTP status checking (`response.ok`), and `204 No Content` (no JSON body to parse!).
- CORS during local cross-port development (`:5500` → `:8000`) and why Nginx eliminates CORS in Phase 7/8.
- Avoiding race conditions in search-as-you-type using debounce + `AbortController`.
- Single source of truth: server computes totals, frontend only displays them.

### 5. Expected Output
- Fully functional full-stack Expense Tracker running locally (Frontend `:5500` ↔ FastAPI `:8000` ↔ PostgreSQL `:5432`) with real database persistence.
- Zero mock data remaining in the app.

### 6. Testing Procedure
1. Start PostgreSQL, FastAPI (`uvicorn` on `:8000`), and static server for `frontend/` (on `:5500` with `CORS_ORIGINS=http://localhost:5500` in local `.env`).
2. Test with **empty DB**: verify `$0.00` KPIs and designed Empty (No Data) states + CTA.
3. Execute PRD Acceptance Criteria in the live browser:
   - `AC-01` (KPI math across today/this month/older)
   - `AC-03` (6-month & 12-month trend continuity with `$0.00` gaps)
   - `AC-04` (Create expense persists across hard refresh `Ctrl+Shift+R`)
   - `AC-05` (Validation inline errors from both client & API)
   - `AC-06` (Edit shifts category breakdown & updates `updated_at` only)
   - `AC-07` (Delete Cancel vs Confirm)
   - `AC-08` (Combined Search + Category + Date Range + Clear Filters)
   - `AC-09` (XSS tag rendered safely + literal `%` search)
   - `AC-10` (Delete sole item on page 2 returns to page 1)
4. Simulate backend outage (stop Uvicorn) → verify Error banner + Retry button appear cleanly (never fake `$0.00`). Restart Uvicorn → click Retry → confirm recovery.
5. Verify Network tab: no redundant double calls, no CORS errors, clean `200`/`201`/`204` responses, and `X-Request-ID` header present.

### 7. Completion Criteria
- All mock data removed; UI communicates strictly through `/api/v1/*`.
- All 5 UI states verified against live backend behaviors.
- Zero console errors, zero unhandled promise rejections.

### 8. Common Errors and Debugging Tips
- **SyntaxError parsing `204` response:** Never call `await response.json()` when `response.status === 204`.
- **CORS blocked in local dev:** Ensure `CORS_ORIGINS` matches exact scheme + host + port (e.g., `http://127.0.0.1:5500` ≠ `http://localhost:5500`).
- **Stale search results overwriting newer ones:** Use `AbortController` on previous search fetches.

### 9. Git Commit Milestone
`feat(integration): connect frontend to live FastAPI backend and remove mocks`

---

## Phase 6: Backend Dockerization

### 1. Objective
Package the FastAPI backend and Alembic migrations into a lean, secure, multi-stage, non-root Docker image and verify it runs cleanly in an isolated container using environment variables.

### 2. Tasks
- Create `backend/.dockerignore` (excluding `.venv`, `__pycache__`, `.pytest_cache`, `tests/`, `.env`, `.git`).
- Create multi-stage `backend/Dockerfile` (`python:3.12-slim` builder installing `/opt/venv`, clean runtime stage copying only venv + `app/` + `alembic/` + `alembic.ini` + entrypoint script).
- Add dedicated non-root user (`appuser`) and switch to `USER appuser`.
- Create `backend/entrypoint.sh` (with Unix `LF` line endings!) that runs `alembic upgrade head` and then `exec uvicorn app.main:app --host 0.0.0.0 --port 8000`.
- Build image locally (`docker build -t ledgerflow-backend:local ./backend`).
- Run container with `--env-file`, port mapping (`-p 8000:8000`), and verify connectivity to PostgreSQL.

### 3. Files to Create or Modify
- `backend/.dockerignore`
- `backend/Dockerfile`
- `backend/entrypoint.sh`

### 4. Concepts I Must Understand
- Multi-stage Docker builds (separating build dependencies from runtime image to shrink size & attack surface).
- Docker layer caching (copying `pyproject.toml` before source code).
- Running containers as a non-root user for security.
- `exec` in shell entrypoints so `uvicorn` receives `SIGTERM` cleanly as PID 1.
- Why `.env` must never be copied into an image (`COPY` + `.dockerignore`).

### 5. Expected Output
- Built `ledgerflow-backend:local` image running cleanly as non-root `appuser`.
- Container automatically applies Alembic migrations on start and responds on `http://localhost:8000/api/v1/health`.

### 6. Testing Procedure
1. Build image: `docker build -t ledgerflow-backend:local ./backend` and inspect image size (`docker images`).
2. Confirm no secrets exist inside image layers (`docker history` / `ls` inside container to confirm no `.env` or `.venv`).
3. Verify non-root user (`docker run --rm --entrypoint id ledgerflow-backend:local`).
4. Run backend container connected to your PostgreSQL container (on a temp bridge network or `host.docker.internal` for local DB) passing env vars at runtime.
5. Verify logs show Alembic `upgrade head` succeeded and Uvicorn listening on `0.0.0.0:8000`.
6. Hit `GET http://localhost:8000/api/v1/health` → `200 OK` (`database: connected`) and `GET /api/v1/expenses` → `200 OK`.
7. Test graceful shutdown (`docker stop <container>`) — exits cleanly in `< 2s`.

### 7. Completion Criteria
- Backend image builds reproducibly from scratch with zero errors.
- Runs as non-root, contains zero baked-in `.env`/secrets, applies migrations safely, and passes live API health check.

### 8. Common Errors and Debugging Tips
- **`exec /app/entrypoint.sh: no such file or directory` on Windows:** Classic `CRLF` (`\r\n`) line-ending issue! Ensure `entrypoint.sh` uses `LF` (`\n`) and add `.gitattributes` if helpful, plus `chmod +x` in the Dockerfile.
- **`localhost` inside container fails to reach host DB:** Inside a container, `localhost` is the container itself. Use Docker network DNS (container name) or `host.docker.internal`.
- **Huge image size:** Verify `.dockerignore` excludes `.venv` and you only copy `/opt/venv` into the final stage.

### 9. Git Commit Milestone
`chore(docker): containerize FastAPI backend with multi-stage non-root image`

---

## Phase 7: Frontend Dockerization

### 1. Objective
Configure Nginx to serve the static frontend assets with security headers, gzip, and proper caching, reverse-proxy `/api/v1/*` to the FastAPI backend, and package it into a minimal Alpine Docker image.

### 2. Tasks
- Create `frontend/.dockerignore` (excluding `.git`, unused local files, editor artifacts).
- Create `frontend/nginx/default.conf`:
  - Serve `/usr/share/nginx/html`
  - Gzip compression for text/JS/CSS/JSON/SVG
  - Cache rules (`index.html` short/no-cache; `vendor/` long-lived cache)
  - Security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, baseline `Content-Security-Policy` allowing `'self'`)
  - `/healthz` endpoint returning `200 ok`
  - Reverse proxy `location /api/v1/` forwarding to `http://backend:8000/api/v1/` with `Host`, `X-Real-IP`, `X-Forwarded-For`, `X-Forwarded-Proto`, and `X-Request-ID` headers
- Create `frontend/Dockerfile` using `nginx:1.27-alpine`.
- Verify `api.js` defaults cleanly to relative `/api/v1` (same-origin) inside Nginx while still allowing optional local dev override.

### 3. Files to Create or Modify
- `frontend/.dockerignore`
- `frontend/nginx/default.conf`
- `frontend/Dockerfile`
- *(Minor check/tweak if needed)* `frontend/js/api.js` (ensure default base URL is `/api/v1`)

### 4. Concepts I Must Understand
- Role of a reverse proxy (single entry point, hiding internal backend port, eliminating CORS).
- Nginx `location` matching, `proxy_pass` trailing slash behavior, and forwarded headers.
- HTTP security headers and baseline Content Security Policy (CSP).
- Static asset caching vs. stale `index.html` prevention.

### 5. Expected Output
- Lightweight `ledgerflow-frontend:local` Nginx image serving the full dashboard and proxying `/api/v1/*` seamlessly to the backend container.

### 6. Testing Procedure
1. Build image: `docker build -t ledgerflow-frontend:local ./frontend` and verify tiny footprint (`nginx:1.27-alpine`).
2. Run frontend container attached to the same Docker network as `backend` (aliased as `backend`) mapping `-p 8080:80`.
3. Validate Nginx config syntax (`nginx -t` inside container).
4. Hit `http://localhost:8080/healthz` → `200 ok`.
5. Open `http://localhost:8080` in browser: confirm UI loads, inspect response headers for security headers & gzip, and confirm API requests go to same-origin `http://localhost:8080/api/v1/*` with zero CORS preflight requests.
6. Confirm zero CSP violations in browser console (especially Chart.js).

### 7. Completion Criteria
- `nginx -t` passes cleanly.
- Dashboard loads and performs full CRUD + filtering through Nginx same-origin proxy.
- Security headers active and zero console/CSP errors.

### 8. Common Errors and Debugging Tips
- **`host not found in upstream "backend"`:** Nginx checks DNS at startup unless `backend` container exists on the same Docker network. Ensure `backend` is running on that network (solved automatically by `depends_on` in Phase 8).
- **Double `/api/v1/api/v1/` 404 bug:** Be exact with `proxy_pass` trailing slashes (`location /api/v1/ { proxy_pass http://backend:8000/api/v1/; }`).
- **CSP blocks inline styles or Chart.js:** Check browser DevTools console for exact CSP directive violation and adjust narrowly (avoid lazy `*` wildcards).

### 9. Git Commit Milestone
`chore(docker): containerize frontend with Nginx static serving and API proxy`

---

## Phase 8: Docker Compose

### 1. Objective
Orchestrate all three services (`db`, `backend`, `frontend`) with a single `docker-compose.yml`, private bridge network (`ledgerflow-net`), named volume (`postgres_data`), health checks, and clean environment configuration.

### 2. Tasks
- Create `docker-compose.yml` defining:
  - `db` (`postgres:16-alpine`), named volume `postgres_data`, `pg_isready` health check, **no** public host port by default (document optional loopback dev override)
  - `backend` (built from `./backend`), internal port `8000`, env vars from `.env`, `/api/v1/health` health check, `depends_on: db (service_healthy)`
  - `frontend` (built from `./frontend`), published `${FRONTEND_PORT:-8080}:80`, `/healthz` health check, `depends_on: backend (service_healthy)`
  - Explicit bridge network `ledgerflow-net`
  - Explicit named volume `postgres_data`
  - Sensible `restart: unless-stopped` policy
- Verify `docker-compose.yml` contains zero hardcoded passwords or credentials.
- Optionally create `docker-compose.override.example.yml` documenting loopback-only `127.0.0.1:5432:5432` for local DB GUI inspection.

### 3. Files to Create or Modify
- `docker-compose.yml`
- *(Optional)* `docker-compose.override.example.yml`

### 4. Concepts I Must Understand
- Docker Compose declarative orchestration (`services`, `networks`, `volumes`).
- Embedded DNS service discovery (`db`, `backend`).
- `depends_on` with `condition: service_healthy` vs. basic container start ordering.
- Named volumes vs. bind mounts vs. ephemeral container filesystems.
- Difference between `docker compose down` (preserves volume) and `docker compose down -v` (wipes volume).

### 5. Expected Output
- Single command `docker compose up --build -d` launches a healthy 3-container stack accessible at `http://localhost:8080`.
- Database and backend remain completely isolated on `ledgerflow-net`.

### 6. Testing Procedure
1. Run `docker compose config` to validate YAML syntax and env substitution.
2. Start stack cleanly: `docker compose up --build -d`.
3. Watch `docker compose ps` until all 3 services show `(healthy)`.
4. Inspect `docker compose logs backend` → verify Alembic migrations ran cleanly.
5. Open `http://localhost:8080`, create 2–3 expenses, verify dashboard charts & KPIs.
6. Confirm port isolation: `localhost:8000` and `localhost:5432` are NOT exposed on the host by default.
7. Run `docker compose down` followed by `docker compose up -d` → confirm all created expenses **persist**.
8. Test clean rebuild: `docker compose up --build -d` → confirm data still persists and zero errors occur.

### 7. Completion Criteria
- All 3 containers reach `healthy` automatically in proper dependency order.
- Full CRUD, charts, filters, and persistence work across restarts.
- Only Nginx port is exposed externally; zero hardcoded secrets exist in `docker-compose.yml`.

### 8. Common Errors and Debugging Tips
- **Backend fails before Postgres is ready:** Confirm `condition: service_healthy` on `db` and `pg_isready -U ${POSTGRES_USER} -d ${POSTGRES_DB}` healthcheck syntax.
- **Healthcheck fails using missing `curl`:** `python:3.12-slim` does not include `curl`; use a tiny `python -c "import urllib.request; ..."` healthcheck or install only if needed.
- **Environment variable mismatch (`localhost` vs `db`):** In `.env` for Docker Compose, `POSTGRES_HOST` must be `db` (and `DATABASE_URL` must point to `@db:5432/`).

### 9. Git Commit Milestone
`chore(compose): add Docker Compose orchestration with network, volume, and health checks`

---

## Phase 9: Docker Hub

### 1. Objective
Manually publish versioned backend and frontend images to Docker Hub and prove they pull and run cleanly in a fresh environment without relying on local source code builds.

### 2. Tasks
- Create two public (or private) repositories on Docker Hub:
  - `<dockerhub-username>/ledgerflow-backend`
  - `<dockerhub-username>/ledgerflow-frontend`
- Create a least-privilege **Docker Hub Access Token** (store safely—never commit; reuse in Phase 10 GitHub Secrets).
- Authenticate locally via `docker login` using the access token.
- Build and tag both images with an explicit version tag and `latest`:
  - `<username>/ledgerflow-backend:v1.0.0` & `:latest`
  - `<username>/ledgerflow-frontend:v1.0.0` & `:latest`
- Push all tags to Docker Hub (`docker push`).
- Verify published tags, sizes, and architecture (`linux/amd64` / multi-arch if desired) in the Docker Hub web UI.
- Perform a clean-environment pull-and-run test (using a temporary folder containing only a prod-style Compose file pointing to `image:` instead of `build:` plus `.env`).

### 3. Files to Create or Modify
- *(Optional)* `docker-compose.prod.yml` (uses published `image:` references instead of local `build:` contexts, parameterized with `${DOCKERHUB_USERNAME}` and `${IMAGE_TAG:-latest}`)

### 4. Concepts I Must Understand
- Docker image registries, repositories, and tag mutability (`:latest` vs. immutable `:v1.0.0` / `:sha`).
- Least-privilege registry access tokens vs. account passwords.
- `build:` (local development) vs. `image:` (registry-based deployment).

### 5. Expected Output
- Both `ledgerflow-backend` and `ledgerflow-frontend` images live on Docker Hub with `:v1.0.0` and `:latest`.
- Clean pull-and-run succeeds without touching local source folders.

### 6. Testing Procedure
1. Push both tagged images and verify tags appear in Docker Hub UI.
2. Remove local images (or use a clean machine/VM) so Docker is forced to pull from Docker Hub.
3. Run `docker compose -f docker-compose.prod.yml up -d` (with `.env` configured) and confirm `docker compose ps` shows all 3 services `healthy`.
4. Open `http://localhost:8080`, add/edit/delete an expense, and verify everything works identically to the local build.

### 7. Completion Criteria
- Images are successfully published to Docker Hub and verified runnable from a clean pull.
- Zero credentials committed to Git.

### 8. Common Errors and Debugging Tips
- **`requested access to the resource is denied`:** Image tag prefix must exactly match your Docker Hub username (`<username>/ledgerflow-backend:...`) and you must be logged in.
- **Wrong CPU architecture (`exec format error`):** If building on Apple Silicon (`arm64`) and deploying on `amd64` Linux, build with `docker buildx build --platform linux/amd64 ...`.

### 9. Git Commit Milestone
`chore(release): add image-based prod Compose file for Docker Hub deployment`

---

## Phase 10: GitHub Actions CI/CD

### 1. Objective
Automate linting, real PostgreSQL testing, Alembic migration verification, Docker image builds, and tagged Docker Hub publishing using GitHub Actions and GitHub Secrets.

### 2. Tasks
- Configure GitHub Repository Secrets in **Settings → Secrets and variables → Actions**:
  - `DOCKERHUB_USERNAME`
  - `DOCKERHUB_TOKEN`
- Create `.github/workflows/docker-publish.yml` matching `SYSTEM_ARCHITECTURE.md` Section 13:
  - Triggers: `pull_request` to `main`, `push` to `main`, `push` tags matching `v*.*.*`
  - **Job 1 (`lint`):** Checkout, set up Python 3.12, install `ruff`, run `ruff check .` and `ruff format --check .` in `backend/`
  - **Job 2 (`test`):** Start PostgreSQL 16 service container with health check, install backend dependencies, run `alembic upgrade head`, verify `alembic downgrade base && alembic upgrade head`, run `pytest -v`
  - **Job 3 (`build-and-publish`):** `needs: [lint, test]`; set up Docker Buildx; build both `backend` and `frontend` images with GitHub Actions cache (`type=gha`)
    - On PRs: build check only (`push: false`)
    - On `main` push / `v*` tag: log in to Docker Hub via secrets and push tagged images (`:sha-<short_commit>`, `:latest`, and semver tags on `v*` releases)
- Push to a feature branch, open a Pull Request to verify CI-only behavior (no push to Docker Hub), then merge to `main` to verify automated publish.

### 3. Files to Create or Modify
- `.github/workflows/docker-publish.yml`

### 4. Concepts I Must Understand
- GitHub Actions hierarchy: workflows, triggers, jobs, steps, `needs` dependencies, and `if:` conditions.
- Service containers inside CI (`services.postgres`) for faithful integration testing.
- GitHub Secrets protection (masked in logs, never exposed to untrusted fork PRs).
- Immutable SHA tagging (`:sha-<short>`) for deployment rollback and auditability.
- Docker Buildx layer caching (`type=gha`) to keep CI runs fast.

### 5. Expected Output
- Automated CI/CD pipeline passing green on Pull Requests and publishing freshly tagged backend/frontend images to Docker Hub automatically on merges to `main` and `v*` tags.

### 6. Testing Procedure
1. Open a test PR with a deliberate lint or test failure → confirm CI blocks merge (red check) and does **not** push to Docker Hub.
2. Fix the issue, push to PR → confirm `lint`, `test` (with Postgres service + Alembic check), and `build` pass green with `push: false`.
3. Merge PR into `main` → verify workflow logs into Docker Hub and pushes both `:sha-<short>` and `:latest`.
4. Confirm new image tags appear on Docker Hub with fresh timestamps.
5. *(Optional)* Push tag `v1.0.0` → confirm semver tags publish cleanly.

### 7. Completion Criteria
- Pipeline passes end-to-end on both PRs and `main`.
- Docker Hub receives automated `:sha` and `:latest` tags on merge.
- No secrets appear in workflow YAML or logs.

### 8. Common Errors and Debugging Tips
- **PostgreSQL service not ready when tests start:** Add `options: --health-cmd pg_isready ...` to the `services.postgres` block in `ci-cd.yml`.
- **Docker push runs on PRs accidentally:** Guard login/push steps with `if: github.event_name != 'pull_request'`.
- **Docker Hub secret typo / expired token:** Double-check secret names match `${{ secrets.DOCKERHUB_USERNAME }}` and `${{ secrets.DOCKERHUB_TOKEN }}` exactly.

### 9. Git Commit Milestone
`ci(actions): add lint, PostgreSQL test, Alembic, Buildx, and Docker Hub pipeline`

---

## Phase 11: Final Testing and Documentation

### 1. Objective
Execute a full production-like end-to-end verification pass (including container restart, database persistence, backup/restore, and clean deployment simulation) and publish clear, thorough `README.md` documentation.

### 2. Tasks
- Execute full end-to-end walkthrough against the **Docker Compose stack using published Docker Hub images** verifying every PRD Acceptance Criterion (`AC-01` through `AC-10`).
- Perform **container restart testing** (`docker compose restart backend`, `restart db`, `restart frontend`) and confirm automatic recovery to `healthy`.
- Perform **database persistence testing** (`docker compose down` → `up -d`, plus test `pg_dump` backup and restore into a fresh test DB).
- Perform **clean deployment simulation** (clone repo into a brand-new folder, copy `.env.example` → `.env`, run Compose, verify zero dependency on prior local caches/state).
- Run final security & hygiene audit: confirm zero hardcoded secrets, zero `innerHTML` XSS sinks, zero debug `console.log`s, clean `git status`, all docs consistent.
- Write comprehensive `README.md` covering:
  - Product overview & screenshot/feature summary
  - Architecture diagram summary & links to `PRD.md`, `SYSTEM_ARCHITECTURE.md`, `IMPLEMENTATION_PLAN.md`
  - Prerequisites & environment variable setup (`.env.example`)
  - Local development workflow (with & without Docker)
  - Alembic migration commands
  - Testing & linting commands (`pytest`, `ruff`)
  - Docker Compose & Docker Hub deployment instructions
  - GitHub Actions CI/CD secrets setup
  - Troubleshooting FAQ

### 3. Files to Create or Modify
- `README.md`
- Any small bug/polish fixes discovered during final E2E testing (keep strictly minimal).

### 4. Concepts I Must Understand
- Difference between unit, integration, and end-to-end/operational smoke testing.
- Logical PostgreSQL backup & restore (`pg_dump` / `pg_restore`).
- Clean-clone verification (eliminating "works on my machine" blind spots).
- Writing README documentation that lets a new developer boot the project in under 5 minutes.

### 5. Expected Output
- Verified, stable `v1.0.0` Expense Tracker running from published Docker Hub images with durable PostgreSQL storage and automated CI/CD.
- Complete, beginner-friendly, production-conscious `README.md`.

### 6. Testing Procedure
1. Execute PRD checklist `AC-01`–`AC-10` on `http://localhost:8080` across desktop (`1440px`), tablet (`768px`), and mobile (`360px`).
2. Run `docker compose restart backend db frontend` → confirm all return `healthy` and data intact.
3. Run `docker compose down && docker compose up -d` → confirm expenses persist.
4. Test `pg_dump` export from `db` container and verify non-empty SQL dump.
5. Perform fresh-clone deploy test following **only** the steps written in `README.md`.
6. Review `PRD.md` Section 14.2 Definition of Done checklist item by item.

### 7. Completion Criteria
- Every PRD Acceptance Criterion (`AC-01`–`AC-10`) and Definition of Done item passes.
- Fresh-clone setup following `README.md` succeeds without undocumented steps.
- `v1.0.0` Git tag created and CI/CD publishes `v1.0.0` release images cleanly.

### 8. Common Errors and Debugging Tips
- **Stale `.env` or leftover volumes masking fresh-clone bugs:** Test in a brand-new directory with a unique Compose project name (`COMPOSE_PROJECT_NAME=ledgerflow_verify`).
- **Missing README step:** Have yourself follow every command literally copy-pasted from `README.md` — fix any skipped step immediately.

### 9. Git Commit Milestone
`docs(release): add comprehensive README and finalize v1.0.0 verification` (followed by Git tag `v1.0.0`)

---

## Final Readiness Checklist (v1.0.0)
- [ ] All 11 phases executed sequentially without skipping tests.
- [ ] `PRD.md`, `SYSTEM_ARCHITECTURE.md`, `IMPLEMENTATION_PLAN.md`, and `README.md` stay aligned.
- [ ] Zero application code committed outside its designated phase.
- [ ] Every milestone committed cleanly to Git and CI/CD green on `main`.
