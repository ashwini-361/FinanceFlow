# Implementation Plan — Invoice Management Dashboard

| | |
|---|---|
| **Date** | 2026-06-07 |
| **Related** | [`PRD.md`](./PRD.md) · [`TRD.md`](./TRD.md) · [`../CLAUDE.md`](../CLAUDE.md) |

How to use this with an AI agent: work **one phase at a time**, top to bottom. Each phase ends with a **Verify** step — do not start the next phase until the current one passes. Keep commits small (one per phase or sub-task). Treat [`TRD.md`](./TRD.md) as the spec for shapes and rules.

Legend: `[ ]` todo · `[~]` stretch goal.

---

## Phase 0 — Repo scaffold
- [ ] Monorepo layout: `/backend`, `/frontend`, `/docs`, root `README.md`, `CLAUDE.md`, `.gitignore`, `.env.example`.
- [ ] `git init`; first commit.
- **Verify:** tree matches the structure in `CLAUDE.md`.

```
invoice-dashboard/
├── backend/
│   ├── src/{config,models,routes,controllers,services,middleware,utils}/
│   ├── scripts/seed.js
│   ├── tests/
│   └── package.json
├── frontend/
│   ├── src/{api,pages,components,hooks}/
│   └── package.json
├── docs/{PRD.md,TRD.md,IMPLEMENTATION-PLAN.md}
├── docker-compose.yml        # stretch
├── CLAUDE.md
└── README.md
```

## Phase 1 — Backend foundation
- [ ] Express app: JSON body parsing, CORS, health route `GET /api/health`.
- [ ] Mongo connection from `MONGO_URI` (`config/db.js`).
- [ ] Central error middleware + `404` handler; error envelope `{ error: { message } }`.
- [ ] `Customer` and `Invoice` models exactly per TRD §3.3 (enums, indexes, `pre('validate')` hooks for tax/total and date check).
- **Verify:** server boots, `/api/health` returns ok, models load without schema errors.

## Phase 2 — Seed script
- [ ] `scripts/seed.js` per TRD §9: clear collections → upsert 61 customers → build name→id map → insert 2,000 invoices with `customer` ref and parsed dates.
- [ ] `npm run seed` wired in `package.json`. Idempotent. Logs final counts.
- **Verify:** after running, DB has exactly **61 customers** and **2,000 invoices**; spot-check one invoice has a populated customer with the right company.

## Phase 3 — Invoice list API
- [ ] `GET /api/invoices` with pagination, sort (`amount`,`dueDate`,`total`,`issueDate`), filters (status, customer, issueDate range, dueDate range), and search (invoiceId OR customer name). Populate `customer` (name, company). Use `.lean()`.
- [ ] Query-param validation: clamp `limit` (≤100), whitelist `sortBy`/`status`, default `page=1,limit=20`.
- [ ] Response envelope with `pagination` block (TRD §4).
- **Verify:** `GET /api/invoices` → 20 items, `total: 2000`, `totalPages: 100`. Each filter narrows correctly; both sort directions work; search hits a known invoiceId and a known customer name.

## Phase 4 — Invoice CRUD
- [ ] `GET /api/invoices/:id` (populated, 404 if missing).
- [ ] `POST /api/invoices`: validate body, **ignore** client tax/total/invoiceId, generate unique `invoiceId`, compute tax/total via hook, `201` + created doc.
- [ ] `PATCH /api/invoices/:id`: validate, update editable fields, recompute tax/total, return updated.
- [ ] `[~] DELETE /api/invoices/:id` (optional; prefer voiding via PATCH).
- **Verify:** creating with a bogus `total` still stores the correct computed total; editing `amount` updates `tax`/`total`; `dueDate < issueDate` returns `400`.

## Phase 5 — Customers & profile API
- [ ] `GET /api/customers` (+ optional `?search=`) → `[{_id,name,company}]`.
- [ ] `GET /api/customers/:id` → `{ customer, metrics }` via aggregation: totalBilled, totalTax, outstanding (`{Sent,Unpaid,Overdue}`), invoiceCount, statusBreakdown.
- [ ] `GET /api/customers/:id/invoices` → reuse list machinery scoped to the customer.
- **Verify:** a customer's `invoiceCount` equals their row count; `outstanding` ignores Paid/Void/Draft; statusBreakdown sums to invoiceCount.

## Phase 6 — Summary API
- [ ] `GET /api/summary` → `{ totals: {totalBilled,totalTax,invoiceCount,customerCount}, topCustomers:[…5] }` (TRD §4, §9).
- **Verify:** `invoiceCount: 2000`, `customerCount: 61`; `topCustomers` has 5 entries sorted descending by `totalBilled`.

## Phase 7 — Backend tests `[~]`
- [ ] Jest + Supertest + mongodb-memory-server; seed a small fixture in `beforeEach`.
- [ ] Cover the cases in TRD §10 (computation, each filter, both sorts, search, create-ignores-client-money, edit-recomputes, date validation, profile metrics, summary ordering).
- **Verify:** `npm test` green.

## Phase 8 — Frontend foundation
- [ ] Vite React app; React Router with routes `/` (dashboard), `/customers/:id` (profile), `/summary`.
- [ ] Axios instance with base URL from env; TanStack Query provider.
- [ ] Typed API client functions mirroring the endpoints; shared status/tax-rate constants.
- **Verify:** app runs; a smoke query renders raw invoice count from the API.

## Phase 9 — Invoice table (F1)
- [ ] Table: invoice ID, customer, amount, tax %, total, status (status as a colored chip).
- [ ] Controls: search box, status filter, issue/due date (single + range), sortable amount & due-date headers, pagination with "Showing X–Y of N".
- [ ] All controls drive **server-side** query params (no client-side filtering of the full set).
- [ ] "New invoice" button opens the modal (Phase 10).
- **Verify:** matches wireframe Screen 1; changing any control refetches; deep state survives page changes.

## Phase 10 — Create / edit modal (F3)
- [ ] Modal form: customer select (from `/api/customers`), **read-only** company auto-filled on select, amount, tax-rate select (0/3/5/18/28), issue/due date, status.
- [ ] Live "Tax · Total (computed)" preview; client-side validation (required, amount ≥ 0, due ≥ issue).
- [ ] Create and edit modes; on success invalidate the invoice list (and profile/summary if affected).
- **Verify:** matches wireframe Screen 3; company fills on customer change; saving refreshes the table; server total is authoritative.

## Phase 11 — Customer profile (F2)
- [ ] Route `/customers/:id`: header (name + company), metric cards (total billed, total tax, outstanding, # invoices), status-count chips, and the invoice history table (reuse Phase 9 component against `/api/customers/:id/invoices`).
- [ ] Link customer names in the dashboard table to their profile.
- **Verify:** matches wireframe Screen 2; metrics equal the API; history paginates.

## Phase 12 — Summary (F4)
- [ ] Route `/summary`: four cards (total billed, total tax, # invoices, # customers) + a top-5-customers ranked bar list.
- **Verify:** matches wireframe Screen 4; numbers equal `/api/summary`.

## Phase 13 — Frontend tests `[~]`
- [ ] Vitest + RTL: table render + pagination; filter/sort change triggers correct query; form validation + tax/total preview + company auto-fill.
- **Verify:** `npm test` green.

## Phase 14 — Docker Compose `[~]`
- [ ] `docker-compose.yml`: `mongo` (named volume), `api` (depends_on mongo), `frontend` (depends_on api); env wired; documented seed step.
- **Verify:** fresh machine → `docker compose up` + seed → working app at the FE URL.

## Phase 15 — README & polish
- [ ] README: overview, prerequisites, env vars, install/run (BE, FE, Mongo), **seed instructions**, **data-modeling rationale** (from TRD §3.2), **assumptions** (from TRD §12), how to run tests, Docker instructions.
- [ ] Final pass: consistent error handling, no console noise, `.env.example` complete, repo clean.
- **Verify:** a reviewer can clone → follow README → see seeded data and all four screens working, end to end.
