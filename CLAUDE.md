# CLAUDE.md

Operating guide for an AI coding agent on this repo. Read this first, every session.

## What we're building
A full-stack **invoice management dashboard** (React + Node/Express + MongoDB/Mongoose) over a fixed seed of **2,000 invoices / 61 customers**. Authoritative specs:
- [`docs/PRD.md`](./docs/PRD.md) — features, user stories, acceptance criteria.
- [`docs/TRD.md`](./docs/TRD.md) — data model, API contract, business rules, decisions, NFRs.
- [`docs/IMPLEMENTATION-PLAN.md`](./docs/IMPLEMENTATION-PLAN.md) — the ordered build plan to execute.

## How to work here
1. Before coding a feature, read the relevant PRD story (acceptance criteria) and the matching TRD section (shapes/rules).
2. Follow `IMPLEMENTATION-PLAN.md` **one phase at a time**; satisfy each phase's **Verify** step before moving on.
3. Make small, focused commits (roughly one per phase/sub-task) with clear messages.
4. If you must deviate from the TRD, say so and add an ADR entry to TRD §8 — don't silently diverge.
5. Don't invent scope. Anything not in the PRD is out of scope unless asked.

## Stack (don't swap without an ADR)
React + Vite · React Router · TanStack Query + Axios · Node + Express · Mongoose · MongoDB · Zod for validation · Jest/Supertest/mongodb-memory-server (BE tests) · Vitest/RTL (FE tests).

## Repo structure
```
backend/   src/{config,models,routes,controllers,services,middleware,utils}/  scripts/seed.js  tests/
frontend/  src/{api,pages,components,hooks}/
docs/      PRD.md  TRD.md  IMPLEMENTATION-PLAN.md
```

## Commands
| | |
|---|---|
| Backend dev | `cd backend && npm run dev` |
| Seed DB | `cd backend && npm run seed` |
| Backend tests | `cd backend && npm test` |
| Frontend dev | `cd frontend && npm run dev` |
| Frontend tests | `cd frontend && npm test` |
| Everything (stretch) | `docker compose up` |

Config via env (`.env`, documented in `.env.example`): `MONGO_URI`, API port, FE API base URL. Never hardcode the Mongo URI.

## Critical business rules — do not violate
- **Money is server-owned.** On create/edit, **ignore any client-sent `tax`, `total`, `invoiceId`.** Compute `tax = round(amount × taxRate/100, 2)` and `total = round(amount + tax, 2)` server-side (the schema `pre('validate')` hook). The client may preview these, but the server value wins.
- **`taxRate` ∈ {0, 3, 5, 18, 28}**; **`status` ∈ {Sent, Unpaid, Overdue, Paid, Void, Draft}**. Enforce as enums.
- **Customer↔company is 1:1.** `company` lives on the `Customer`; invoices reference a customer by ObjectId. No `Company` collection.
- **`dueDate ≥ issueDate`**; reject otherwise with `400`.
- **`outstanding`** = Σ `total` where status ∈ `{Sent, Unpaid, Overdue}`.
- **`invoiceId`** is server-generated (`INV-#######`) and immutable after creation.
- Aggregation/filter/sort/pagination happens **in MongoDB** — never load all 2,000 rows into Node or filter on the client.

## API conventions
- Base path `/api`. Success: data + (for lists) a `pagination` block. Error: `{ "error": { "message": string, "details"?: any } }`.
- Status codes: validation `400`, not-found `404`, created `201`, server error `500` (no stack traces in responses).
- List endpoints are always paginated: default `limit=20`, hard cap `100`.
- Use `.lean()` for read-only list queries; `populate('customer', 'name company')` when returning invoices.

## Conventions
- Dates stored as `Date`, sent/received as ISO `YYYY-MM-DD`.
- Validate request bodies **and** query params at the route edge.
- Keep controllers thin; put query/aggregation logic in `services/`.
- Frontend: server state via TanStack Query (no manual loading flags); invalidate affected queries after a mutation; reuse the invoice-table component for the customer history view.

## Definition of done (per feature)
Acceptance criteria in the PRD pass · matches the wireframe screen · server-side data ops · validation + error handling in place · (stretch) tests cover the happy path and key edge cases. Update the README's run/rationale/assumptions sections as features land.

## Pitfalls to avoid
- Trusting client-provided money fields. (No.)
- Float drift — compute with the `round2` helper; don't chain raw float math.
- Fetching everything then paginating/filtering in React.
- Forgetting indexes (status, customer, issueDate, dueDate) — the API must stay fast.
- Letting `tax`/`total` go stale after an `amount`/`taxRate` edit — the hook must run on every write path.
