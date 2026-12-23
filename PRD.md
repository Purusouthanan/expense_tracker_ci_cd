# Product Requirements Document (PRD)

**Product Name:** LedgerFlow — Personal Expense Tracker (working title)  
**Document Version:** 1.0.0  
**Target Release:** v1.0.0 (MVP)  
**Status:** Draft — Ready for Engineering Planning  
**Last Updated:** 2026-12-23  
**Primary Stack:** HTML5 / CSS3 / Vanilla JS · FastAPI / SQLAlchemy / Pydantic · PostgreSQL / Alembic · Nginx / Docker / Docker Compose / GitHub Actions / Docker Hub

---

## Table of Contents

1. [Product Overview](#1-product-overview)
2. [Problem Statement](#2-problem-statement)
3. [Target Users](#3-target-users)
4. [Product Objectives](#4-product-objectives)
5. [Functional Requirements](#5-functional-requirements)
6. [Non-Functional Requirements](#6-non-functional-requirements)
7. [Detailed Feature Descriptions](#7-detailed-feature-descriptions)
8. [User Workflows](#8-user-workflows)
9. [API-Level Requirements](#9-api-level-requirements)
10. [Database Entity Requirements](#10-database-entity-requirements)
11. [UI/UX Design Requirements](#11-uiux-design-requirements)
12. [Error and Edge-Case Handling](#12-error-and-edge-case-handling)
13. [Out-of-Scope Features](#13-out-of-scope-features-v100)
14. [Acceptance Criteria](#14-acceptance-criteria)
15. [Future Improvements](#15-future-improvements)
16. [Appendix A: Architecture & Environment Reference](#appendix-a-architecture--environment-reference)
17. [Appendix B: Glossary](#appendix-b-glossary)

---

## 1. Product Overview

### 1.1 Vision
**LedgerFlow** is a clean, responsive, self-hosted personal expense tracking web application that pairs a **premium modern fintech dashboard experience** with a disciplined, production-oriented full-stack architecture.

Users can quickly record daily expenses, manage past entries, filter and search transactions, and gain immediate visual insight into where their money goes—without account bloat, bank linking, or unnecessary complexity.

### 1.2 Dual Purpose
This project serves two tightly aligned goals:

1. **Product Goal:** Deliver a fast, intuitive, visually refined personal expense tracker that makes everyday expense logging effortless and financial visibility immediate.
2. **Engineering & Learning Goal:** Provide hands-on, end-to-end practical experience with:
   - Designing and documenting RESTful APIs with **FastAPI**, **Pydantic**, and **SQLAlchemy**
   - Modeling relational financial data and managing schema evolution with **PostgreSQL** and **Alembic**
   - Building a framework-free **HTML5 / CSS3 / Vanilla JavaScript** fintech UI served via **Nginx**
   - Containerizing multi-service applications using **Docker** and **Docker Compose**
   - Automating testing, linting, container builds, and image publishing via **GitHub Actions** and **Docker Hub**

### 1.3 System Architecture Summary
LedgerFlow uses a **simple monolithic 3-tier containerized architecture** (no microservices):

```mermaid
flowchart LR
    User["User Browser (Desktop / Tablet / Mobile)"]
    Nginx["Nginx Container (Static UI + Reverse Proxy)"]
    API["FastAPI Backend Container (Uvicorn)"]
    DB["PostgreSQL Database Container (Named Volume)"]

    User -->|"HTTP :8080 (UI & /api/v1/*)"| Nginx
    Nginx -->|"Serves HTML/CSS/JS"| User
    Nginx -->|"Proxies /api/v1/*"| API
    API -->|"SQLAlchemy + psycopg"| DB
```

| Layer | Technology | Responsibility |
|---|---|---|
| Presentation / Web Server | HTML5, CSS3, Vanilla JS (ES Modules), Nginx | Renders responsive dashboard UI, validates UX inputs, calls REST APIs, proxies `/api/v1/*` to backend |
| Application / API | Python, FastAPI, Pydantic v2, SQLAlchemy 2.x, Uvicorn | Business logic, input validation, aggregation queries, structured error handling, OpenAPI docs |
| Database & Migrations | PostgreSQL 16, Alembic | Persistent ACID storage, numeric precision, constraint enforcement, versioned schema migrations |
| Delivery & Operations | Docker, Docker Compose, GitHub Actions, Docker Hub | Local orchestration, automated CI checks, container image builds, registry publishing |

### 1.4 Key Architectural Decisions (v1.0.0)
- **Single-user MVP:** No login/authentication in v1 to keep focus on core API, database, UI, and DevOps fundamentals.
- **Exact decimal arithmetic:** All monetary amounts are stored as PostgreSQL `NUMERIC(12, 2)`, processed via Python `Decimal`, and serialized as fixed 2-decimal strings in JSON (e.g., `"42.50"`) to eliminate floating-point rounding errors.
- **Single configurable currency:** Controlled by `DEFAULT_CURRENCY` environment variable (default: `USD`). No currency conversion in v1.
- **Timezone-aware reference dates:** `created_at` and `updated_at` are stored in UTC (`TIMESTAMPTZ`). Business calendar dates (`expense_date`) are stored as `DATE`. "Today" and "Current Month" KPIs are evaluated using `APP_TIMEZONE` (default: `UTC`).
- **Same-origin routing via Nginx:** Nginx serves the frontend and reverse-proxies `/api/v1/*` to the FastAPI container, avoiding cross-origin friction in Docker Compose while still supporting configurable `CORS_ORIGINS` for standalone local development.
- **Zero hardcoded secrets:** All credentials and runtime settings are injected through environment variables documented in `.env.example`.

---

## 2. Problem Statement

Individuals who want to track personal spending often face a frustrating choice:

- **Spreadsheets** are flexible but tedious on mobile, lack immediate visual insights, require manual formulas, and are prone to accidental data corruption.
- **Full-featured finance apps** overwhelm users with bank-linking credentials, subscriptions, ads, upsells, and complex budgeting features they do not need.
- **Basic beginner CRUD projects** teach syntax but lack realistic fintech data handling (`NUMERIC` precision, timezone-safe aggregations, Alembic migrations, reverse proxies, CI/CD pipelines) and ship with poor, unpolished interfaces that are unpleasant to actually use.

**Therefore**, there is a clear need for a **focused, zero-bloat personal expense tracker** that is genuinely enjoyable to use daily while demonstrating clean, maintainable full-stack and DevOps engineering practices.

---

## 3. Target Users

### 3.1 Primary Persona — The Everyday Personal Tracker ("Alex")
- **Profile:** Student, early-career professional, or solo household member who wants quick visibility into daily and monthly discretionary spending.
- **Needs:** Log an expense in under 10 seconds, check how much was spent today and this month at a glance, spot the biggest spending category, and locate or fix an entry effortlessly.
- **Pain Points:** Hates slow forms, cluttered menus, forced bank connections, and clunky tables on mobile phones.

### 3.2 Secondary Persona — The Self-Hosting Developer / Learner ("Sam")
- **Profile:** Software developer building practical fluency in FastAPI, PostgreSQL, Alembic, Docker, Docker Compose, GitHub Actions, and Docker Hub.
- **Needs:** Clear architecture boundaries, realistic REST contracts, proper validation and error handling, reproducible one-command local startup (`docker compose up`), and an automated build-test-publish pipeline.
- **Pain Points:** Toy tutorials that hardcode credentials, skip migrations, ignore edge cases, or omit real deployment workflows.

---

## 4. Product Objectives

### 4.1 User & Product Objectives
| ID | Objective | Success Indicator |
|---|---|---|
| OBJ-01 | Provide instant financial visibility on app load | Dashboard displays all 4 KPIs, recent transactions, category breakdown, and monthly trends within 1.5s on local deployment |
| OBJ-02 | Make expense entry and editing frictionless | Adding a valid expense requires at most 4 inputs (Description, Amount, Category, Date) and completes in under 10 seconds |
| OBJ-03 | Deliver accurate, trustworthy financial calculations | Zero floating-point discrepancies between individual rows, filtered totals, category breakdowns, and monthly trends |
| OBJ-04 | Ensure effortless transaction discovery | Users can combine search, category filter, and date range filter seamlessly with clear active-filter visibility |
| OBJ-05 | Deliver a premium fintech UX across devices | Responsive layout works cleanly across desktop (1440px), tablet (768px), and mobile (360px) with polished states and zero console errors |

### 4.2 Engineering & DevOps Learning Objectives
| ID | Objective | Verification |
|---|---|---|
| OBJ-06 | Clean layered FastAPI backend | Strict separation of API routers, Pydantic schemas, service/business logic, SQLAlchemy models, and configuration |
| OBJ-07 | Versioned relational schema management | Database schema is created and evolved solely via Alembic migrations (never ad-hoc `create_all()` in runtime startup) |
| OBJ-08 | Reproducible container orchestration | Fresh clone + `.env` setup starts Nginx, FastAPI, and PostgreSQL cleanly with persistent data across restarts |
| OBJ-09 | Automated CI/CD quality gate | GitHub Actions runs linting, automated tests against PostgreSQL, migration checks, Docker builds, and pushes versioned images to Docker Hub on `main`/release |
| OBJ-10 | Zero-secret configuration discipline | No database credentials, hostnames, or environment-specific settings hardcoded in source code or Dockerfiles |

---

## 5. Functional Requirements

Priority definitions: **P0** = Must have for v1.0.0 MVP; **P1** = Strongly recommended within v1.0.0 scope (simple polish); **P2** = Deferred (see Section 15).

### 5.1 Dashboard (`FR-DASH`)
| ID | Requirement | Priority |
|---|---|---|
| FR-DASH-01 | Display **Total Expenses** across all recorded transactions. | P0 |
| FR-DASH-02 | Display **Current Month's Expenses** (1st of current month through today in `APP_TIMEZONE`). | P0 |
| FR-DASH-03 | Display **Today's Expenses** (transactions matching today's date in `APP_TIMEZONE`). | P0 |
| FR-DASH-04 | Display **Total Transaction Count** across all recorded transactions. | P0 |
| FR-DASH-05 | Display **Recent Transactions** (default 5 most recent entries ordered by `expense_date DESC, created_at DESC`), with a link/action to view all expenses. | P0 |
| FR-DASH-06 | Display a **Category-wise Expense Breakdown** showing total amount, transaction count, and percentage share per category (defaulting to current month with an optional toggle for all-time). | P0 |
| FR-DASH-07 | Display **Monthly Spending Trends** as a contiguous chronological series (default last 6 months, toggleable to 12 months), including `$0.00` entries for months with no expenses. | P0 |
| FR-DASH-08 | Automatically refresh dashboard KPIs, charts, and recent transactions after any expense is created, edited, or deleted. | P0 |

### 5.2 Expense Management (`FR-EXP`)
| ID | Requirement | Priority |
|---|---|---|
| FR-EXP-01 | Users can **create** a new expense with description, amount, category, and date. | P0 |
| FR-EXP-02 | Users can **view all expenses** in a paginated, sortable table (card list on mobile). | P0 |
| FR-EXP-03 | Users can **view full details** of a single expense (including full UUID and `created_at` / `updated_at` timestamps). | P1 |
| FR-EXP-04 | Users can **edit** an existing expense's description, amount, category, and date. `id` and `created_at` remain immutable. | P0 |
| FR-EXP-05 | Users can **delete** an existing expense after explicit confirmation via a modal dialog. | P0 |
| FR-EXP-06 | Show the matching **filtered record count** and **filtered total amount** above the expense table. | P1 |

### 5.3 Filtering, Searching & Sorting (`FR-FLT`)
| ID | Requirement | Priority |
|---|---|---|
| FR-FLT-01 | Filter expenses by **Category** (single selection from the 8 canonical categories, or "All Categories"). | P0 |
| FR-FLT-02 | Filter expenses by **Date Range** using `start_date` and/or `end_date` (inclusive), plus quick presets (`Today`, `Last 7 Days`, `This Month`, `Last Month`, `All Time`). | P0 |
| FR-FLT-03 | Search expenses by **Description** using case-insensitive partial substring matching with debounced input. | P0 |
| FR-FLT-04 | Combine category filter, date range filter, and description search simultaneously using logical `AND`. | P0 |
| FR-FLT-05 | Provide a single **Clear Filters** action to reset all active search/filter criteria and return to page 1. | P0 |
| FR-FLT-06 | Sort expenses by `expense_date`, `amount`, `description`, `category`, or `created_at` in ascending or descending order (default: `expense_date DESC, created_at DESC`). | P1 |

### 5.4 Expense Categories (`FR-CAT`)
| ID | Requirement | Priority |
|---|---|---|
| FR-CAT-01 | Support exactly the 8 canonical expense categories: `Food`, `Transportation`, `Shopping`, `Entertainment`, `Healthcare`, `Education`, `Bills`, `Other`. | P0 |
| FR-CAT-02 | Expose canonical categories (name, visual color token, icon key) via a backend API endpoint so the UI stays synchronized with backend validation. | P0 |
| FR-CAT-03 | Reject any create, update, or filter request specifying an unrecognized category value. | P0 |

### 5.5 Configuration, Health & Integration (`FR-CFG` / `FR-OPS`)
| ID | Requirement | Priority |
|---|---|---|
| FR-CFG-01 | Frontend communicates exclusively with the FastAPI backend through versioned REST APIs (`/api/v1/*`). | P0 |
| FR-CFG-02 | Backend owns all business logic, validation rules, date reference logic, and financial aggregations. | P0 |
| FR-CFG-03 | All database credentials and runtime settings are supplied via environment variables (no hardcoded credentials). | P0 |
| FR-OPS-01 | Expose a `/api/v1/health` endpoint reporting application status and PostgreSQL connectivity for container health checks and monitoring. | P0 |
| FR-OPS-02 | Provide reproducible Dockerfiles for both backend (FastAPI) and frontend (Nginx) and orchestrate all services via Docker Compose. | P0 |
| FR-OPS-03 | Automate linting, tests, migration checks, Docker builds, and Docker Hub pushes via GitHub Actions. | P0 |

---

## 6. Non-Functional Requirements

### 6.1 Performance
- **API Latency:** P95 response time `< 200 ms` for CRUD endpoints and `< 400 ms` for dashboard aggregation endpoints against a dataset of 10,000 expenses on standard local container hardware.
- **Database Aggregation:** All sums, counts, category groupings, and monthly rollups MUST be computed in PostgreSQL (`SUM`, `COUNT`, `GROUP BY`, `DATE_TRUNC`)—never by loading all rows into Python memory.
- **Frontend Responsiveness:** Search input debounced by `300 ms`; initial static asset payload (excluding optional self-hosted chart script) `< 150 KB` gzipped.
- **Pagination Safety:** List endpoints enforce pagination (`default page_size=20`, `max page_size=100`) to prevent unbounded responses.

### 6.2 Data Integrity & Reliability
- **Monetary Precision:** Zero floating-point types (`FLOAT`, `DOUBLE`) for money anywhere in PostgreSQL or Python business logic. Use `NUMERIC(12, 2)` and `Decimal` exclusively.
- **ACID Persistence:** Every write operation executes inside a database transaction that rolls back atomically on failure.
- **Durable Storage:** PostgreSQL data resides on a named Docker volume so container restarts and rebuilds never wipe user expenses.
- **Graceful Degradation:** When the backend or database is unavailable, the UI displays a clear, non-destructive error banner with a **Retry** button and never shows misleading `$0.00` totals.

### 6.3 Security & Privacy
- **No Hardcoded Secrets:** `.env` is gitignored; `.env.example` contains only placeholder keys and safe non-secret defaults.
- **SQL Injection Prevention:** All database queries use SQLAlchemy parameterized queries/ORM constructs; zero raw string concatenation of user inputs. Search patterns must properly escape SQL `LIKE` wildcards (`%`, `_`, `\`).
- **XSS Prevention:** Frontend MUST escape/render untrusted user strings (e.g., `description`) via `textContent` or safe DOM creation—never raw `innerHTML` interpolation.
- **Error Sanitization:** Production `500` responses never expose Python tracebacks, SQL statements, connection strings, or internal host details.
- **Container Hardening:** Backend container runs as a non-root user; images use pinned slim/alpine base versions; database port exposure is optional/local-only via Compose configuration.
- **CORS Hygiene:** Explicit origin allowlist via `CORS_ORIGINS` env var; wildcard `*` is discouraged outside local development.
- **Request Tracing:** Every API response includes an `X-Request-ID` header (echoed from request or generated server-side) matching structured logs.

### 6.4 Maintainability & Testability
- **Modular Structure:** Clear boundaries between API routes, Pydantic schemas, service layer, SQLAlchemy ORM models, DB session management, and settings.
- **Static Quality:** Python code passes `ruff` linting and formatting checks in CI.
- **Automated Testing:** Backend unit and integration tests run with `pytest` against a real PostgreSQL instance (not SQLite, to ensure parity on `UUID`, `NUMERIC`, `CHECK`, and `DATE_TRUNC` behavior).
- **Schema Governance:** Every schema change is committed as a reversible Alembic migration (`upgrade` and `downgrade`).

### 6.5 Compatibility & Accessibility
- **Browsers:** Latest 2 stable versions of Chrome, Edge, Firefox, and Safari.
- **Viewports:** Fully usable without horizontal page overflow at `360px` (mobile), `768px` (tablet), `1024px` (small desktop), and `1440px`+ (widescreen desktop).
- **Accessibility:** Target **WCAG 2.1 AA** compliance—minimum `4.5:1` text contrast, keyboard-navigable controls and modals, visible focus rings, proper semantic HTML (`<main>`, `<nav>`, `<table>`, `<label>`), and `aria-*` attributes for dialogs, live toast regions, and sort states.

### 6.6 Observability & Operations
- **Structured Logging:** Backend emits structured JSON logs (or configurable readable dev logs via `LOG_LEVEL`) containing timestamp, level, request ID, HTTP method, path, status code, and duration. Never log sensitive env vars or full DB URLs with passwords.
- **Health Checks:** Docker Compose defines `healthcheck` directives for PostgreSQL (`pg_isready`), FastAPI (`/api/v1/health`), and Nginx so startup order uses `service_healthy` conditions.
- **API Documentation:** FastAPI auto-generates OpenAPI 3.x documentation (`/docs` and `/redoc`), optionally toggleable off in `production` mode via `APP_ENV`.

---

## 7. Detailed Feature Descriptions

### 7.1 Dashboard
The landing view gives users an immediate executive snapshot of personal spending.

- **KPI Summary Row (4 Cards):**
  1. **Total Expenses** — Cumulative sum of all recorded expenses (`currency`-formatted). Secondary label: `"All time"`.
  2. **This Month** — Sum of expenses from the 1st of the current month to today (`APP_TIMEZONE`). Secondary label: e.g., `"Dec 2026"` plus optional month-over-month % delta indicator (`▲` / `▼`) when prior-month data exists.
  3. **Today** — Sum of expenses where `expense_date == today` (`APP_TIMEZONE`). Secondary label: formatted date (e.g., `"Dec 23, 2026"`).
  4. **Transactions** — Total count of all recorded expenses. Secondary label: `"Total entries"`.
- **Monthly Spending Trends Card:**
  - Bar chart (with subtle rounded tops and hover tooltips) showing total spending per calendar month for the last **6 months** (default) or **12 months** via a segmented toggle.
  - Months with zero recorded spending are still plotted on the X-axis with `$0.00` value to preserve accurate time spacing.
  - Displays a horizontal baseline and formatted Y-axis currency ticks (abbreviated nicely on mobile, e.g., `$1.2k`).
- **Category-wise Breakdown Card:**
  - Donut chart visualizing percentage share of spending across categories, centered with total amount for the selected period (`This Month` default, toggleable to `All Time`).
  - Adjacent ordered legend list sorted by highest amount descending, showing color dot, category name, transaction count, exact amount, and percentage (rounded to 1 decimal place; percentages sum accurately or note rounding).
  - Clicking a category row navigates to the Expenses view pre-filtered to that category.
  - Zero-spend categories are omitted from the donut segments (to avoid visual clutter) and may appear muted at `0%` or summarized cleanly.
- **Recent Transactions Card:**
  - Compact table/list showing the **5 most recent expenses** (`expense_date DESC, created_at DESC`).
  - Displays category icon badge, description, category pill, formatted date, and right-aligned amount.
  - Includes a **"View all expenses →"** link navigating to the Expenses view.

### 7.2 Expense Management (CRUD)
- **Add Expense:** Accessible from a prominent primary **"+ Add Expense"** button in the header on both Dashboard and Expenses views. Opens a clean modal dialog with fields:
  - **Description** (text input, required, trimmed, 1–255 chars, character counter shown near limit)
  - **Amount** (numeric decimal input, required, `> 0.00` and `<= 999,999,999.99`, max 2 decimal places, currency prefix indicator)
  - **Category** (styled select dropdown with color indicator, required, defaults to unselected placeholder or user's last-used category — v1 default: explicit selection required to avoid mis-categorization)
  - **Date** (native HTML date picker, required, defaults to today's date in `as_of_date`, max attribute set to today)
- **View All Expenses:** Dedicated view presenting a crisp data table (desktop/tablet) or stacked transaction cards (mobile) with columns:
  - Date
  - Description (truncated gracefully with tooltip/detail access if very long)
  - Category (color-coded pill badge)
  - Amount (right-aligned, tabular numerals)
  - Created (subtle formatted date/time on wide desktop or inside detail drawer)
  - Actions (View / Edit / Delete icon buttons with accessible labels and hover tooltips)
- **Expense Detail Drawer (P1):** Clicking a row opens a lightweight detail modal/drawer showing full untruncated description, exact amount, category, expense date, full Expense ID (UUID), `created_at`, and `updated_at` (displayed in browser local timezone with UTC tooltip), plus Edit and Delete triggers.
- **Edit Expense:** Opens the same modal component pre-populated with the selected expense's current values. Saving submits `PUT /api/v1/expenses/{expense_id}`, updates the record, closes the modal, shows a success toast, and refreshes the active view (and dashboard metrics if visible).
- **Delete Expense:** Clicking Delete opens a confirmation modal summarizing the target entry (*"Delete 'Grocery run' ($64.20 on Dec 22, 2026)? This action cannot be undone."*). Confirming sends `DELETE /api/v1/expenses/{expense_id}`. On `204`, closes modal, shows toast, handles empty-page boundary (e.g., deleting the only item on page 3 automatically navigates to page 2), and refreshes data.

### 7.3 Search, Filter, Sort & Pagination
- **Search:** Debounced (`300 ms`) text input with magnifying glass icon and inline clear (`×`) button. Case-insensitive substring match against `description`.
- **Category Filter:** Dropdown with `"All Categories"` plus all 8 canonical categories.
- **Date Range Filter:** Start Date and End Date inputs paired with convenient quick-preset chips (`All Time`, `Today`, `Last 7 Days`, `This Month`, `Last Month`). Selecting a preset updates the date pickers; editing a picker manually switches the preset highlight to `Custom`.
- **Filter Feedback Bar:** Displays active result count and filtered sum (e.g., `"Showing 14 expenses · Total: $412.80"`), active filter chips removable individually, and a **"Clear Filters"** button whenever any filter is non-default.
- **Sorting:** Clicking sortable column headers toggles `asc` / `desc` with clear chevron indicators and `aria-sort`.
- **Pagination:** Shows item range (`"1–20 of 84"`), Previous / Next buttons, page numbers (compact on mobile), and page size selector (`10`, `20`, `50`). Resets to page `1` whenever search, filters, sort, or page size change.
- **URL State (P1):** Optionally mirror active filters/page in query parameters (e.g., `#/expenses?category=Food&page=1`) so refreshing the browser or sharing a local link preserves the view.

### 7.4 Canonical Expense Categories
All 8 categories are fixed in v1.0.0 with consistent visual tokens across backend metadata and frontend badges/charts:

| Category | Icon Key | Accent Color (Hex) | Tint Background (Hex) | Example Expenses |
|---|---|---|---|---|
| `Food` | `utensils` | `#EA580C` (Orange) | `#FFF7ED` | Groceries, coffee, restaurants, takeout |
| `Transportation` | `car` | `#2563EB` (Blue) | `#EFF6FF` | Fuel, transit pass, rideshare, parking |
| `Shopping` | `shopping-bag` | `#DB2777` (Pink) | `#FDF2F8` | Clothing, electronics, household items |
| `Entertainment` | `film` | `#7C3AED` (Violet) | `#F5F3FF` | Streaming, movies, concerts, games |
| `Healthcare` | `heart-pulse` | `#DC2626` (Red) | `#FEF2F2` | Pharmacy, doctor visits, dental, insurance co-pay |
| `Education` | `graduation-cap` | `#0891B2` (Cyan) | `#ECFEFF` | Books, online courses, tuition, certifications |
| `Bills` | `receipt` | `#4F46E5` (Indigo) | `#EEF2FF` | Rent, electricity, internet, mobile plan |
| `Other` | `tag` | `#475569` (Slate) | `#F1F5F9` | Gifts, fees, miscellaneous expenses |

> **Accessibility Note:** Badge text uses high-contrast darkened shades matching each category family against its light tint background to maintain WCAG AA (`>= 4.5:1`) contrast.

---

## 8. User Workflows

### 8.1 Initial App Load (Dashboard)
```mermaid
sequenceDiagram
    actor U as User
    participant FE as Frontend (Nginx / JS)
    participant API as FastAPI Backend
    participant DB as PostgreSQL

    U->>FE: Opens application URL
    FE->>FE: Renders app shell + skeleton loaders
    par Parallel initial fetch
        FE->>API: GET /api/v1/categories
        FE->>API: GET /api/v1/dashboard/summary
        FE->>API: GET /api/v1/dashboard/category-breakdown?period=current_month
        FE->>API: GET /api/v1/dashboard/monthly-trends?months=6
        FE->>API: GET /api/v1/expenses?page=1&page_size=5&sort_by=expense_date&sort_order=desc
    end
    API->>DB: Parameterized SQL queries & aggregations
    DB-->>API: Rows & exact NUMERIC aggregates
    API-->>FE: 200 OK JSON responses
    FE->>FE: Renders KPIs, charts, and recent transactions
```

### 8.2 Add a New Expense
1. User clicks **"+ Add Expense"** from Dashboard or Expenses view.
2. Add Expense modal opens with focus placed on **Description**; **Date** defaults to `as_of_date` (today).
3. User enters Description, Amount, selects Category, and confirms/changes Date.
4. Client performs immediate inline validation (non-empty description, numeric amount `> 0`, max 2 decimals, category chosen, date not in future).
5. User clicks **"Save Expense"**; button switches to disabled loading state (`"Saving..."`).
6. Frontend sends `POST /api/v1/expenses`.
7. Backend validates payload via Pydantic v2, executes `INSERT` in PostgreSQL, and returns `201 Created` with the persisted expense object.
8. Frontend closes modal, displays toast `"Expense added"`, and refreshes the current view's data (KPIs, charts, recent list, or expenses table).
9. *Error branch:* If backend returns `422`, modal remains open, user input is preserved, and field-level error messages from `error.details` are rendered beneath the matching inputs.

### 8.3 Filter & Search Expenses
1. User navigates to the **Expenses** view.
2. User types `"coffee"` in the Search input; after `300 ms` debounce, frontend sends `GET /api/v1/expenses?search=coffee&page=1&page_size=20...`.
3. User selects `Food` in Category dropdown and `This Month` quick-preset chip.
4. Frontend updates query parameters, resets `page` to `1`, and fetches matching records.
5. UI renders active filter chips, filtered count + total amount bar, and matching rows.
6. *Empty branch:* If zero records match, UI renders the **Filtered Empty State** (*"No expenses match your filters"*) with a **"Clear Filters"** button.
7. Clicking **"Clear Filters"** resets search, category, and dates to defaults and re-fetches page `1`.

### 8.4 Edit an Existing Expense
1. User clicks the **Edit** icon on a transaction row (or inside the Detail Drawer).
2. Modal opens in Edit mode pre-filled with the row's current values (fetched or read from state; best practice: fetch `GET /api/v1/expenses/{expense_id}` if stale risk exists).
3. User modifies one or more fields and clicks **"Save Changes"**.
4. Frontend sends `PUT /api/v1/expenses/{expense_id}`.
5. Backend verifies record exists (`404` if missing/already deleted), validates full payload (`422` if invalid), updates mutable columns and `updated_at`, returns `200 OK`.
6. Frontend closes modal, displays toast `"Expense updated"`, and refreshes active data.

### 8.5 Delete an Expense
1. User clicks the **Delete** icon on a transaction row.
2. Confirmation modal displays the expense's description, formatted amount, and date.
3. User clicks **"Cancel"** (or presses `Esc`) → modal closes with zero network call.
4. User clicks **"Delete Expense"** → button shows loading state; frontend sends `DELETE /api/v1/expenses/{expense_id}`.
5. Backend deletes row and returns `204 No Content` (or `404 Not Found` if already removed).
6. Frontend closes modal, shows toast `"Expense deleted"`, adjusts `page` downward if the current page is now empty and `page > 1`, and refreshes the table and dashboard summary.

### 8.6 First-Time User (Zero Data State)
1. Fresh database after Alembic migrations contains `0` expenses.
2. Dashboard renders `$0.00` KPIs cleanly, displays thoughtful empty illustrations/messages in the Category Breakdown, Monthly Trends, and Recent Transactions cards, and surfaces a prominent **"+ Add Your First Expense"** CTA button.

---

## 9. API-Level Requirements

### 9.1 General API Conventions
- **Base Path:** `/api/v1`
- **Content Type:** `application/json` (UTF-8) for all request and response bodies (except `204 No Content`).
- **Date & Timestamp Formats:**
  - Calendar dates (`expense_date`, `start_date`, `end_date`, `as_of_date`): ISO-8601 `YYYY-MM-DD`.
  - Timestamps (`created_at`, `updated_at`): ISO-8601 UTC string with `Z` suffix (e.g., `"2026-12-23T08:43:47Z"`).
  - Month buckets (`month`): ISO-8601 year-month `"YYYY-MM"`.
- **Monetary Representation:** Fixed 2-decimal string (e.g., `"42.50"`, `"1250.00"`) in JSON responses to guarantee exact precision across languages. On write (`POST`/`PUT`), backend accepts JSON string `"42.50"` or number `42.5` (rejecting booleans, `NaN`, `Infinity`, values `<= 0`, or more than 2 decimal places).
- **HTTP Method Design:** `PUT` is used for full resource updates because the Edit Expense form submits all four mutable fields explicitly; `PATCH` is intentionally omitted in v1 to keep the API surface minimal and clear.
- **Request Tracing:** Optional client header `X-Request-ID`; server always returns `X-Request-ID` in response headers and error payloads.

### 9.2 Standard Error Envelope
All `4xx` and `5xx` error responses MUST conform to this uniform JSON schema (including FastAPI/Pydantic validation errors via custom exception handlers):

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

Standard error codes:

| HTTP Status | `error.code` | When Used |
|---|---|---|
| `400` | `INVALID_DATE_RANGE` | `start_date > end_date` on filtered queries |
| `404` | `EXPENSE_NOT_FOUND` | No expense exists with the given `expense_id` |
| `422` | `VALIDATION_ERROR` | Invalid request body, invalid UUID format, unknown category, invalid amount, future date, invalid pagination/sort params |
| `500` | `INTERNAL_SERVER_ERROR` | Unexpected unhandled server error (sanitized message) |
| `503` | `DATABASE_UNAVAILABLE` | Health check fails to reach PostgreSQL |

### 9.3 Endpoint Summary Matrix

| Method | Path | Description | Success Code |
|---|---|---|---|
| `GET` | `/api/v1/health` | Service liveness & PostgreSQL readiness check | `200 OK` |
| `GET` | `/api/v1/categories` | List canonical expense categories & UI metadata | `200 OK` |
| `GET` | `/api/v1/dashboard/summary` | KPI totals, transaction count, currency & reference date | `200 OK` |
| `GET` | `/api/v1/dashboard/category-breakdown` | Category totals, counts & percentages | `200 OK` |
| `GET` | `/api/v1/dashboard/monthly-trends` | Contiguous monthly spending series | `200 OK` |
| `GET` | `/api/v1/expenses` | List expenses with search, filter, sort & pagination | `200 OK` |
| `GET` | `/api/v1/expenses/{expense_id}` | Fetch a single expense by UUID | `200 OK` |
| `POST` | `/api/v1/expenses` | Create a new expense | `201 Created` |
| `PUT` | `/api/v1/expenses/{expense_id}` | Fully update an existing expense | `200 OK` |
| `DELETE` | `/api/v1/expenses/{expense_id}` | Delete an existing expense | `204 No Content` |

---

### 9.4 Endpoint Specifications

#### 9.4.1 `GET /api/v1/health`
Verifies API responsiveness and executes a lightweight `SELECT 1` against PostgreSQL.

- **Response `200 OK`:**
```json
{
  "status": "healthy",
  "database": "connected",
  "version": "1.0.0",
  "timestamp": "2026-12-23T08:43:47Z"
}
```
- **Response `503 Service Unavailable`:** Uses standard error envelope with `code: "DATABASE_UNAVAILABLE"`.

---

#### 9.4.2 `GET /api/v1/categories`
Returns the canonical list of supported categories in display order.

- **Response `200 OK`:**
```json
{
  "items": [
    { "name": "Food", "icon": "utensils", "color": "#EA580C", "bg_color": "#FFF7ED" },
    { "name": "Transportation", "icon": "car", "color": "#2563EB", "bg_color": "#EFF6FF" },
    { "name": "Shopping", "icon": "shopping-bag", "color": "#DB2777", "bg_color": "#FDF2F8" },
    { "name": "Entertainment", "icon": "film", "color": "#7C3AED", "bg_color": "#F5F3FF" },
    { "name": "Healthcare", "icon": "heart-pulse", "color": "#DC2626", "bg_color": "#FEF2F2" },
    { "name": "Education", "icon": "graduation-cap", "color": "#0891B2", "bg_color": "#ECFEFF" },
    { "name": "Bills", "icon": "receipt", "color": "#4F46E5", "bg_color": "#EEF2FF" },
    { "name": "Other", "icon": "tag", "color": "#475569", "bg_color": "#F1F5F9" }
  ]
}
```

---

#### 9.4.3 `GET /api/v1/dashboard/summary`
Returns high-level KPI metrics evaluated relative to `APP_TIMEZONE`.

- **Query Parameters:** None.
- **Response `200 OK`:**
```json
{
  "total_expenses": "4285.75",
  "current_month_expenses": "842.30",
  "previous_month_expenses": "790.10",
  "today_expenses": "28.50",
  "total_transaction_count": 64,
  "currency": "USD",
  "timezone": "UTC",
  "as_of_date": "2026-12-23"
}
```
> Note: `previous_month_expenses` is included to power the optional month-over-month delta badge without an extra request. When no expenses exist, all monetary fields return `"0.00"` and `total_transaction_count` returns `0`.

---

#### 9.4.4 `GET /api/v1/dashboard/category-breakdown`
Returns aggregated spending grouped by category.

- **Query Parameters:**
  - `period` (optional enum: `current_month` | `all_time`, default: `current_month`).
  - `start_date` / `end_date` (optional `YYYY-MM-DD`): if either is provided, custom inclusive date bounds override `period`. Must satisfy `start_date <= end_date` (otherwise `400 INVALID_DATE_RANGE`).
- **Response `200 OK`:**
```json
{
  "period": "current_month",
  "start_date": "2026-12-01",
  "end_date": "2026-12-23",
  "currency": "USD",
  "total_amount": "842.30",
  "items": [
    {
      "category": "Bills",
      "total_amount": "350.00",
      "transaction_count": 3,
      "percentage": 41.6
    },
    {
      "category": "Food",
      "total_amount": "245.80",
      "transaction_count": 7,
      "percentage": 29.2
    }
  ]
}
```
> Sample payload shows top 2 categories for brevity (remaining categories account for the balance of `"842.30"`). In production responses, categories with `0` transactions are omitted from `items`. Results are sorted by `total_amount DESC, category ASC`. When total is `"0.00"`, `items` is `[]`.

---

#### 9.4.5 `GET /api/v1/dashboard/monthly-trends`
Returns monthly total spending in chronological order ending with the current month (`APP_TIMEZONE`).

- **Query Parameters:**
  - `months` (optional integer, `1 <= months <= 24`, default: `6`).
- **Response `200 OK`:**
```json
{
  "currency": "USD",
  "months_requested": 6,
  "items": [
    { "month": "2026-07", "label": "Jul 2026", "total_amount": "612.40", "transaction_count": 8 },
    { "month": "2026-08", "label": "Aug 2026", "total_amount": "0.00", "transaction_count": 0 },
    { "month": "2026-09", "label": "Sep 2026", "total_amount": "705.20", "transaction_count": 9 },
    { "month": "2026-10", "label": "Oct 2026", "total_amount": "690.55", "transaction_count": 10 },
    { "month": "2026-11", "label": "Nov 2026", "total_amount": "790.10", "transaction_count": 11 },
    { "month": "2026-12", "label": "Dec 2026", "total_amount": "842.30", "transaction_count": 12 }
  ]
}
```

---

#### 9.4.6 `GET /api/v1/expenses`
Returns a paginated, filtered, sorted list of expenses plus summary totals across the *filtered* set.

- **Query Parameters:**

| Parameter | Type | Default | Constraints / Notes |
|---|---|---|---|
| `category` | enum | `null` | Exact match against the 8 canonical categories |
| `start_date` | `DATE` | `null` | Inclusive lower bound (`YYYY-MM-DD`) |
| `end_date` | `DATE` | `null` | Inclusive upper bound (`YYYY-MM-DD`); must be `>= start_date` |
| `search` | string | `null` | Trimmed, max 100 chars; case-insensitive substring match on `description` (`ILIKE`, wildcards escaped) |
| `sort_by` | enum | `expense_date` | `expense_date` \| `amount` \| `description` \| `category` \| `created_at` |
| `sort_order` | enum | `desc` | `asc` \| `desc` (secondary deterministic tie-breaker: `created_at DESC, id DESC`) |
| `page` | integer | `1` | `>= 1` |
| `page_size` | integer | `20` | `1 <= page_size <= 100` |

- **Response `200 OK`:**
```json
{
  "items": [
    {
      "id": "8f14e45f-ceea-467f-a8e2-2f0f8f7b1a91",
      "description": "Weekly grocery shopping",
      "amount": "84.20",
      "category": "Food",
      "expense_date": "2026-12-22",
      "created_at": "2026-12-22T18:10:05Z",
      "updated_at": "2026-12-22T18:10:05Z"
    }
  ],
  "total": 64,
  "total_amount": "4285.75",
  "page": 1,
  "page_size": 20,
  "total_pages": 4,
  "currency": "USD"
}
```
> When `total == 0`, `items` is `[]`, `total_amount` is `"0.00"`, and `total_pages` is `0`.

---

#### 9.4.7 `GET /api/v1/expenses/{expense_id}`
- **Path Parameter:** `expense_id` (UUID v4 string).
- **Response `200 OK`:** Single Expense object (same shape as an entry in `items` above).
- **Errors:** `422 VALIDATION_ERROR` (malformed UUID), `404 EXPENSE_NOT_FOUND` (no matching record).

---

#### 9.4.8 `POST /api/v1/expenses`
- **Request Body:**
```json
{
  "description": "Airport taxi ride",
  "amount": "34.50",
  "category": "Transportation",
  "expense_date": "2026-12-23"
}
```
- **Field Validation Rules:**

| Field | Rules |
|---|---|
| `description` | Required string; leading/trailing whitespace stripped; length `1..255` after strip; cannot be blank |
| `amount` | Required; numeric string or finite number (not bool); strictly `> 0.00` and `<= 999999999.99`; at most 2 decimal places |
| `category` | Required; must exactly match one of the 8 canonical categories |
| `expense_date` | Required ISO date `YYYY-MM-DD`; must be `>= 2000-01-01` and `<= today` in `APP_TIMEZONE` |
- **Response `201 Created`:** Full persisted Expense object including generated `id`, `created_at`, `updated_at`.
- **Errors:** `422 VALIDATION_ERROR`.

---

#### 9.4.9 `PUT /api/v1/expenses/{expense_id}`
Replaces all four mutable fields (`description`, `amount`, `category`, `expense_date`). `id` and `created_at` are immutable; `updated_at` is set to current UTC timestamp.

- **Request Body:** Identical schema and validation rules to `POST /api/v1/expenses`.
- **Response `200 OK`:** Updated Expense object.
- **Errors:** `404 EXPENSE_NOT_FOUND`, `422 VALIDATION_ERROR`.

---

#### 9.4.10 `DELETE /api/v1/expenses/{expense_id}`
Permanently removes an expense row (hard delete in v1).

- **Response `204 No Content`:** Empty body.
- **Errors:** `404 EXPENSE_NOT_FOUND`, `422 VALIDATION_ERROR`.

---

## 10. Database Entity Requirements

### 10.1 Entity-Relationship Overview
LedgerFlow v1 intentionally keeps a **single normalized entity** (`expenses`) to avoid unnecessary join complexity and over-engineering.

```mermaid
erDiagram
    EXPENSES {
        uuid id PK "Default gen_random_uuid()"
        varchar_255 description "NOT NULL, trimmed non-empty"
        numeric_12_2 amount "NOT NULL, CHECK > 0"
        varchar_32 category "NOT NULL, CHECK IN (8 categories)"
        date expense_date "NOT NULL, CHECK >= 2000-01-01"
        timestamptz created_at "NOT NULL, DEFAULT NOW() (UTC)"
        timestamptz updated_at "NOT NULL, DEFAULT NOW() (UTC)"
    }
```

### 10.2 Table Specification: `expenses`

| Column | PostgreSQL Type | Nullability | Default | Constraints & Notes |
|---|---|---|---|---|
| `id` | `UUID` | `NOT NULL` | `gen_random_uuid()` | Primary Key (`pk_expenses`). UUID chosen over sequential integer to prevent ID enumeration and prepare for future multi-user/sync features. |
| `description` | `VARCHAR(255)` | `NOT NULL` | — | `CHECK (char_length(btrim(description)) > 0)` (`ck_expenses_description_not_blank`). |
| `amount` | `NUMERIC(12, 2)` | `NOT NULL` | — | `CHECK (amount > 0 AND amount <= 999999999.99)` (`ck_expenses_amount_positive`). Exact decimal arithmetic. |
| `category` | `VARCHAR(32)` | `NOT NULL` | — | `CHECK (category IN ('Food','Transportation','Shopping','Entertainment','Healthcare','Education','Bills','Other'))` (`ck_expenses_category_valid`). |
| `expense_date` | `DATE` | `NOT NULL` | — | `CHECK (expense_date >= DATE '2000-01-01')` (`ck_expenses_date_min`). Named `expense_date` (not `date`) to avoid SQL/Python keyword shadowing. Upper bound (`<= today` in `APP_TIMEZONE`) is enforced at application layer. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | `CURRENT_TIMESTAMP` | Stored in UTC; immutable after insert. |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | `CURRENT_TIMESTAMP` | Stored in UTC; refreshed on every `PUT` update. *(Internal/audit column supplementing the 6 core user-facing fields.)* |

> **Architectural Rationale — `VARCHAR(32) + CHECK` vs. native PostgreSQL `ENUM`:**  
> Using `VARCHAR` with a named `CHECK` constraint enforces identical domain integrity while keeping future **Alembic** migrations clean, reversible, and lock-minimal when adding or renaming categories.

### 10.3 Indexing Strategy
| Index Name | Definition | Purpose |
|---|---|---|
| `pk_expenses` | `PRIMARY KEY (id)` | Single-row lookups, updates, deletes |
| `ix_expenses_date_created` | `(expense_date DESC, created_at DESC)` | Default list sort, recent transactions, date-range filters, monthly trends |
| `ix_expenses_category_date` | `(category, expense_date DESC)` | Category filter combined with date ordering and category breakdowns |
| `ix_expenses_description_trgm` *(optional P1)* | GIN index on `description` (`pg_trgm`) | Accelerate substring `ILIKE` search only if dataset grows significantly; simple `ILIKE` is sufficient below ~50k rows |

### 10.4 Alembic Migration & Seed Policy
- **Migration Tool:** Alembic configured to read `DATABASE_URL` dynamically from environment variables (never hardcoded in `alembic.ini`).
- **Initial Migration:** `0001_create_expenses_table` creates `expenses`, all named `CHECK` constraints, and indexes, with a clean `downgrade()` dropping the table.
- **No Auto-DDL in App Code:** FastAPI startup MUST NOT call `Base.metadata.create_all()`. Migrations run explicitly as a deployment/startup step (e.g., `alembic upgrade head`).
- **Naming Conventions:** SQLAlchemy `MetaData` defines explicit naming conventions (`ix_`, `uq_`, `ck_`, `fk_`, `pk_`) so Alembic autogenerated diffs remain deterministic.
- **Seed Data (Dev Only):** Provide an optional, idempotent development seed script/command (never auto-executed in production) so developers can preview realistic charts and pagination immediately.

---

## 11. UI/UX Design Requirements

### 11.1 Aesthetic Direction
**Target Feel:** Modern fintech SaaS product (calm, confident, crisp — inspired by Stripe Dashboard, Mercury, and Linear). Avoid heavy drop shadows, neon gradients, cramped tables, or generic Bootstrap-style CRUD screens.

### 11.2 Design Tokens

#### Color Palette (Light Theme — v1 Default)
| Token | Value | Usage |
|---|---|---|
| `--color-bg-canvas` | `#F8FAFC` | Main app background behind cards |
| `--color-bg-surface` | `#FFFFFF` | Cards, modals, tables, topbar, sidebar |
| `--color-bg-subtle` | `#F1F5F9` | Hover rows, input fills, muted pills |
| `--color-border` | `#E2E8F0` | Subtle 1px card/divider hairlines |
| `--color-text-primary` | `#0F172A` | Headings, KPI figures, table amounts |
| `--color-text-secondary` | `#475569` | Body copy, table labels |
| `--color-text-muted` | `#64748B` | Captions, placeholders, timestamps |
| `--color-accent` | `#4F46E5` | Primary CTA, active nav state, chart highlight (hover `#4338CA`) |
| `--color-accent-soft` | `#EEF2FF` | Active nav tint, focus halo |
| `--color-success` | `#059669` | Positive feedback toasts, healthy state |
| `--color-danger` | `#DC2626` | Delete CTA, validation errors (soft tint `#FEF2F2`) |
| `--color-warning` | `#D97706` | Caution notices, spending increase indicator |

#### Typography
- **Font Stack:** `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif` (self-hosted WOFF2 or clean system fallback so Docker offline mode renders identically without broken CDN fonts).
- **Tabular Numerals:** `font-variant-numeric: tabular-nums` MUST be applied to all KPI totals, chart axes, table amounts, and percentage labels so columns align vertically.
- **Type Scale:**
  - Page title: `24px / 32px`, `600` weight, `-0.02em` tracking
  - KPI value: `28px / 34px`, `700` weight, `-0.02em` tracking
  - Card title: `16px / 24px`, `600` weight
  - Body / table row: `14px / 20px`, `400–500` weight
  - Caption / label / badge: `12px / 16px`, `500` weight

#### Spacing, Radii & Elevation
- **Spacing Scale:** Strict `4px` base unit (`4, 8, 12, 16, 20, 24, 32, 48px`).
- **Card Padding:** `20px–24px` on desktop, `16px` on mobile.
- **Border Radius:** Cards `12px`, Buttons/Inputs `8px`, Badges/Pills `9999px`, Modals `16px`.
- **Elevation:** Restrained, crisp layering — `1px solid var(--color-border)` paired with whisper-soft shadow `0 1px 2px rgba(15, 23, 42, 0.04)`; modal shadow `0 20px 40px rgba(15, 23, 42, 0.12)`.
- **Motion:** Subtle `150ms–200ms cubic-bezier(0.2, 0.8, 0.2, 1)` transitions on hover, modal fade/scale, and drawer slide. Respect `prefers-reduced-motion: reduce`.

### 11.3 Responsive Layout & Navigation

| Breakpoint | Width | Navigation | Dashboard Grid | Expenses Display |
|---|---|---|---|---|
| Mobile | `< 768px` | Compact top bar + hamburger slide-over drawer (or bottom tab bar for Dashboard / Expenses + floating Add button) | KPIs: 1–2 col stacked; Charts: 1 col stacked | Stacked transaction cards (no horizontal scroll) |
| Tablet | `768px – 1023px` | Collapsible slim header/drawer | KPIs: 2×2 grid; Charts: 1 col stacked | Compact table (hide `Created` column) |
| Desktop | `>= 1024px` | Fixed left sidebar (`240px`) + slim top header (`64px`) | KPIs: 4-col row; Charts: 7/5 asymmetric split (Trends 7 cols, Breakdown 5 cols); Recent Transactions: full width | Full crisp data table with max container width `1400px` |

### 11.4 Component & Chart Specifications
- **Charts:** Render via **self-hosted Chart.js (pinned vendor file)** or **custom accessible SVG/Canvas**—no hard runtime dependency on external CDNs so containerized deployments remain self-contained and reliable.
- **Interactive Tooltips:** Hovering/focusing bars or donut slices shows exact currency amount, transaction count, and period/percentage.
- **Category Badges:** Uniform pill shape containing optional small icon dot + exact category title text using colors from `GET /api/v1/categories`.
- **Buttons:** Clear hierarchy — Primary (solid Indigo), Secondary (white + border), Ghost (icon actions on rows), Destructive (solid Red inside confirmation modal only).

### 11.5 UI State Matrix
Every data-driven component MUST explicitly design and handle 5 states:

| State | Visual Behavior |
|---|---|
| **Loading** | Soft animated shimmer skeleton matching final card/row height (prevents layout shift / CLS) |
| **Populated** | Crisp aligned data with smooth hover interactions and live tooltips |
| **Empty (No Data)** | Friendly minimal SVG illustration, concise copy (*"No expenses recorded yet"*), and direct **"+ Add Expense"** CTA |
| **Empty (Filtered)** | Copy (*"No expenses match your current filters"*) and **"Clear Filters"** secondary CTA |
| **Error** | Inline alert panel explaining issue in plain English (e.g., *"Couldn't load spending data. Please try again."*) + **Retry** button; never mask errors as `$0.00` |

### 11.6 Form Validation & Feedback
- Validate on **blur** and on **submit** (avoid yelling errors on the very first keystroke).
- Render field-level inline error text in `--color-danger` paired with an error border and `aria-invalid="true"` + `aria-describedby`.
- Preserve all typed user input if an API call fails.
- Show non-blocking bottom-right **toast notifications** (auto-dismiss in `4s`, manually dismissible, `role="status"` / `aria-live="polite"`) for create, edit, delete successes and transient failures.

---

## 12. Error and Edge-Case Handling

| Category | Scenario | Expected Behavior |
|---|---|---|
| **Validation** | Empty or whitespace-only description (`"   "`) | Trimmed to empty; rejected with `422` (`description` error). |
| **Validation** | Description exceeds `255` chars | UI prevents or flags overflow; backend rejects with `422`. |
| **Numeric** | Amount is `0`, negative (`-5.00`), `NaN`, `Infinity`, or non-numeric (`"abc"`) | Rejected client-side and server-side (`422`); never coerced to `0`. |
| **Numeric** | Amount has `> 2` decimal places (e.g., `12.345`) | Rejected with `422` (*"Amount may have at most 2 decimal places"*) instead of silently rounding. |
| **Numeric** | Very large valid amount (e.g., `999999999.99`) or floating-point classic (`0.1 + 0.2`) | Handled strictly in `NUMERIC(12, 2)` / `Decimal`; KPI displays exact sum (`0.30`). Amounts `> 999999999.99` rejected with `422`. |
| **Category** | Forged/unknown category (`"Crypto"`) or wrong casing (`"food"`) | Rejected with `422` listing allowed categories. |
| **Dates** | Future `expense_date` (tomorrow in `APP_TIMEZONE`) | UI sets `max` on date input; backend rejects with `422`. |
| **Dates** | Absurdly old date (`1899-01-01`) or impossible calendar date (`2026-02-30`) | Rejected with `422`. |
| **Dates** | `start_date > end_date` in filter query | Client flags inline before request; backend returns `400 INVALID_DATE_RANGE`. |
| **Dates / Timezone** | Late-night entry near midnight or leap year (`Feb 29`) / year rollover (`Dec 31` → `Jan 1`) | "Today" and "Current month" always derive consistently from `APP_TIMEZONE`; monthly trend math handles variable month lengths accurately (using calendar month arithmetic, never `30 * days`). |
| **Search** | User types SQL wildcards (`%`, `_`, `\`) or quotes (`'`) | Properly escaped before `ILIKE` matching; parameterized query treats input strictly as literal text. |
| **Security / XSS** | Description contains `<script>alert(1)</script>` or HTML tags | Stored safely as literal text; rendered via `textContent` so markup never executes. |
| **Unicode / Emoji** | Description contains accented characters, CJK text, or emoji (`"Café ☕"`) | UTF-8 end-to-end across browser, FastAPI, and PostgreSQL. |
| **CRUD / Concurrency** | Editing or deleting an expense that was already deleted in another tab | Backend returns `404 EXPENSE_NOT_FOUND`; UI shows friendly toast (*"This expense no longer exists"*) and refreshes list. |
| **Double Submit** | User rapidly double-clicks "Save Expense" or "Delete" | Primary button is immediately disabled during in-flight request to prevent duplicate records. |
| **Pagination** | Deleting the last remaining row on page `N` (`N > 1`) | Frontend detects empty page on refresh and automatically requests page `N - 1`. |
| **Pagination** | Requesting out-of-range page (e.g., `page=99` when `total_pages=3`) | Backend returns `200 OK` with `items: []` and accurate `total`, `total_pages` metadata. |
| **Database Down** | PostgreSQL container restarting or unreachable | `/api/v1/health` returns `503`; API returns sanitized `500`/`503` JSON; UI displays error banner with Retry. |
| **Cold Start Race** | Backend starts before Postgres finishes initializing | Compose uses `depends_on: { db: { condition: service_healthy } }` and migration entrypoint retries briefly with bounded backoff. |
| **Empty Dataset** | Fresh database with `0` expenses | All dashboard endpoints return `200 OK` with `"0.00"` totals, `0` counts, and empty arrays; UI renders intentional empty states. |

---

## 13. Out-of-Scope Features (v1.0.0)

The following capabilities are **explicitly excluded** from v1.0.0 to protect scope, clarity, and delivery velocity:

- Payment gateway integrations (Stripe, PayPal, Razorpay, etc.)
- Bank account syncing / open banking APIs (Plaid, Yodlee, etc.)
- AI/LLM features (smart categorization, spending assistants, receipt OCR)
- Authentication, user accounts, RBAC, or OAuth/SSO
- Microservices architecture or message queues (Kafka, RabbitMQ, Redis Celery)
- Multi-currency accounts and live exchange-rate conversion
- Budgets, spending alerts, email/push notifications
- Recurring/scheduled expenses and future expense forecasting
- Split expenses, shared households, or reimbursement workflows
- CSV/PDF/Excel import and export
- Receipt image / file attachments
- Dark mode theme toggle *(deferred to v1.1)*
- Native iOS/Android mobile apps or offline-first PWA sync

---

## 14. Acceptance Criteria

### 14.1 Functional Acceptance Criteria (Given / When / Then)

- **AC-01 (Dashboard KPIs — `FR-DASH-01`..`04`):**  
  *Given* 3 expenses exist (`$10.00` today, `$25.50` earlier this month, `$100.00` two months ago), *when* the Dashboard loads, *then* Total Expenses = `$135.50`, This Month = `$35.50`, Today = `$10.00`, and Total Transactions = `3`.
- **AC-02 (Zero-Data Dashboard — `FR-DASH-01`..`07`):**  
  *Given* the database has `0` expenses, *when* the Dashboard loads, *then* all KPI values show `$0.00` / `0`, all 3 cards display designed empty states, and a CTA to add the first expense is visible.
- **AC-03 (Monthly Trends Continuity — `FR-DASH-07`):**  
  *Given* expenses exist in the current month and 3 months ago (with none in the 2 months between), *when* the 6-month trend loads, *then* exactly 6 sequential months are returned and the 2 empty months appear with `"0.00"`.
- **AC-04 (Create Expense — `FR-EXP-01`, `FR-DASH-08`):**  
  *Given* a user opens Add Expense and enters `"Lunch"`, `"14.75"`, `"Food"`, and today's date, *when* they click Save, *then* `POST /api/v1/expenses` returns `201`, the modal closes, a success toast appears, and dashboard KPIs/charts reflect the new `+$14.75`.
- **AC-05 (Validation Feedback — `FR-EXP-01`, `FR-CAT-03`):**  
  *Given* a user submits amount `0` or `-10`, or sends an unknown category directly to the API, *when* validated, *then* the backend returns `422` using the standard error envelope and the UI shows clear inline errors without losing valid inputs.
- **AC-06 (Edit Expense — `FR-EXP-04`):**  
  *Given* an existing expense is edited from `$20.00` (`Food`) to `$35.00` (`Shopping`), *when* saved, *then* `PUT /api/v1/expenses/{id}` returns `200`, `created_at` is unchanged, `updated_at` is updated, and category breakdown shifts `$20.00` out of `Food` and `$35.00` into `Shopping`.
- **AC-07 (Delete Expense & Confirmation — `FR-EXP-05`):**  
  *Given* a user clicks Delete on an expense, *when* they click Cancel in the confirmation dialog, *then* nothing is deleted; *when* they confirm Delete, *then* `DELETE` returns `204`, the row disappears, toast confirms deletion, and totals recalculate immediately.
- **AC-08 (Combined Filters & Search — `FR-FLT-01`..`05`):**  
  *Given* multiple expenses across categories and dates, *when* a user filters by `Food`, sets a date range, and types `"coffee"`, *then* only records matching **all three** criteria (`AND`) are returned, filtered count/total reflect only matching rows, and **Clear Filters** restores the full paginated list.
- **AC-09 (XSS & Wildcard Safety — `FR-FLT-03`, NFR Security):**  
  *Given* a user saves description `<img src=x onerror=alert(1)>` and searches `%`, *when* rendered and queried, *then* the tag renders harmlessly as plain text and searching `%` matches only descriptions containing a literal `%`.
- **AC-10 (Pagination Boundary — `FR-EXP-02`):**  
  *Given* 21 expenses exist with `page_size=20`, *when* the user navigates to page 2 and deletes the sole expense on page 2, *then* the UI automatically transitions back to page 1 displaying 20 items.

### 14.2 Engineering & DevOps Definition of Done
- [ ] All endpoints match Section 9 schemas, HTTP status codes, and standard error envelope.
- [ ] Automated OpenAPI docs render cleanly at `/docs`.
- [ ] Database schema created exclusively via Alembic migrations (`upgrade head` and `downgrade base` verified clean).
- [ ] `pytest` suite passes against PostgreSQL covering CRUD, validation, edge cases, filtering, search, pagination, and dashboard aggregations.
- [ ] `ruff` lint/format passes with zero errors.
- [ ] Frontend has zero browser console errors and passes visual spot-checks at `360px`, `768px`, and `1440px`.
- [ ] `docker compose pull && docker compose up -d` starts `db`, `backend`, and `frontend` cleanly on a fresh clone using published Docker Hub images and `.env` copied from `.env.example`, with healthy checks passing.
- [ ] Data persists across `docker compose down` and `docker compose up` (volume retained).
- [ ] GitHub Actions workflow passes on PR/push (lint, tests against Postgres service, migration check, Docker build) and publishes tagged images to Docker Hub on `main` / version tags.
- [ ] `README.md` documents local setup, environment variables, API overview, migration commands, testing, Docker Compose usage, and CI/CD secret configuration.
- [ ] Zero hardcoded credentials or secrets committed anywhere in the repository.

---

## 15. Future Improvements

| Phase | Proposed Enhancement | Architectural Consideration from v1 |
|---|---|---|
| **v1.1 — Polish & Power Features** | CSV export (respecting active filters), Dark Mode toggle (CSS custom properties), keyboard shortcuts (`N` for new expense, `/` for search focus), Expense Detail Drawer polish | Design tokens already use CSS variables; filtering logic is cleanly centralized in backend service layer |
| **v1.2 — Budgeting & Insights** | Monthly overall & per-category budgets with progress bars, recurring expense templates, optional note/tags field | Add `budgets` and `recurring_rules` tables via Alembic migrations; `updated_at` and UUID keys already present |
| **v1.3 — Data Portability** | CSV import with preview & validation, receipt attachment upload (object storage / S3-compatible) | Keep file storage externalized behind env-configured adapter |
| **v2.0 — Multi-User SaaS** | User registration/login (JWT / HTTP-only session cookies), password hashing (`argon2`), per-user data isolation, multi-currency support with exchange rates | Add `users` table + `user_id` FK on `expenses` via Alembic; UUID primary keys already prevent ID guessing |
| **v2.x — Ecosystem & Ops** | Cloud deployment (VM/VPS with HTTPS via Caddy/Traefik or Let's Encrypt), automated PostgreSQL backups, Prometheus/OpenTelemetry metrics, custom user-defined categories | `categories` can evolve from `CHECK`-constrained column to a `categories` table with FK migration |

---

## Appendix A: Architecture & Environment Reference

### A.1 Required Environment Variables (`.env.example` Contract)
*No real secrets are included here or committed to source control.*

| Variable | Example Default | Required | Purpose |
|---|---|---|---|
| `POSTGRES_USER` | `expense_user` | Yes | PostgreSQL role name |
| `POSTGRES_PASSWORD` | `change_me_local_only` | Yes | PostgreSQL password (must be overridden in prod) |
| `POSTGRES_DB` | `expense_tracker` | Yes | PostgreSQL database name |
| `POSTGRES_HOST` | `db` | Yes | Database host (`db` inside Docker Compose, `localhost` outside) |
| `POSTGRES_PORT` | `5432` | Yes | PostgreSQL port |
| `DATABASE_URL` | `postgresql+psycopg://...` | Yes | Full SQLAlchemy connection URI (composed or supplied) |
| `APP_ENV` | `development` | No | `development` \| `staging` \| `production` (controls docs/log format) |
| `APP_TIMEZONE` | `UTC` | No | IANA timezone for "Today" and "Current Month" boundaries |
| `DEFAULT_CURRENCY` | `USD` | No | ISO 4217 currency code returned by dashboard/list APIs |
| `LOG_LEVEL` | `INFO` | No | Python logging threshold |
| `CORS_ORIGINS` | `http://localhost:8080` | No | Comma-separated allowed origins (for non-proxy local dev) |
| `FRONTEND_PORT` | `8080` | No | Host port mapped to Nginx container |

### A.2 GitHub Actions & Docker Hub CI/CD Flow
```mermaid
flowchart LR
    Push["Push / PR to main"] --> Lint["Lint & Format (ruff)"]
    Push --> Test["Pytest + Alembic Upgrade Check (PostgreSQL Service)"]
    Lint --> Build["Build Backend & Nginx Docker Images"]
    Test --> Build
    Build -->|"On main / v* tag only"| Publish["Push Tagged Images to Docker Hub (:sha, :latest / :vX.Y.Z)"]
```

Required GitHub Repository Secrets (configured in GitHub UI, never in code):
- `DOCKERHUB_USERNAME`
- `DOCKERHUB_TOKEN` (least-privilege access token)

---

## Appendix B: Glossary

| Term | Definition |
|---|---|
| **ACID** | Atomicity, Consistency, Isolation, Durability — database transaction guarantees |
| **Alembic** | Database schema migration tool for SQLAlchemy |
| **Canonical Categories** | The exact 8 approved v1 expense categories enforced identically by DB, API, and UI |
| **CLS** | Cumulative Layout Shift — visual stability metric prevented by skeleton loaders |
| **IANA Timezone** | Standardized region/city timezone identifier (e.g., `UTC`, `America/New_York`, `Asia/Kolkata`) |
| **KPI** | Key Performance Indicator (the 4 top-level financial summary cards on the Dashboard) |
| **MVP** | Minimum Viable Product — the focused v1.0.0 scope defined in this document |
| **Tabular Numerals** | Fixed-width numeric glyph styling (`font-variant-numeric: tabular-nums`) ensuring clean column alignment |
| **WCAG 2.1 AA** | Web Content Accessibility Guidelines standard for visual contrast, keyboard use, and semantic markup |

---

## Document Verification Summary
- All 15 required PRD sections are present and complete.
- Canonical categories (8), column names (`id`, `description`, `amount`, `category`, `expense_date`, `created_at`, `updated_at`), JSON formats (`NUMERIC(12, 2)` strings, UTC ISO-8601 timestamps, `YYYY-MM-DD` dates), API paths (`/api/v1/*`), HTTP status codes, and environment variable names are consistent across every section.
- `expenses` table schema, constraints, and `NUMERIC(12, 2)` precision align identically with Section 9 validation rules and Section 12 edge cases.
- Sample numbers reconcile across API responses (`total_expenses` / `total_transaction_count` = `"4285.75"` / `64`; `current_month_expenses` / `2026-12` = `"842.30"`; `previous_month_expenses` / `2026-11` = `"790.10"`; 6-month trend window covers 50 of 64 transactions and `$3,640.55` of `$4,285.75`).
- Scope boundaries match product goals with zero contradictions between Functional Requirements, API specs, Database schema, UI/UX design, Acceptance Criteria, and Out-of-Scope exclusions.
