# PRD — Invoice Management Dashboard

| | |
|---|---|
| **Status** | Draft v1 |
| **Date** | 2026-06-07 |
| **Owner** | _you_ |
| **Related** | [`TRD.md`](./TRD.md) · [`IMPLEMENTATION-PLAN.md`](./IMPLEMENTATION-PLAN.md) |

---

## 1. Overview

A full-stack web app for managing invoices. It ingests a seed dataset of **2,000 invoices across 61 customers** and exposes it through a performant API and an interactive dashboard. Users can browse and filter invoices, drill into a customer's full billing history, create and edit invoices, and view top-line analytics.

This is an internship assignment; the goal is a clean, correct, well-documented implementation — not a feature-complete commercial product.

## 2. Goals & non-goals

**Goals**
- Sensible, well-justified data model backed by the real seed data.
- A paginated, sortable, filterable invoice table wired to a real API.
- A customer profile view with per-customer metrics and history.
- A create/edit invoice form with server-computed tax and total.
- A summary/analytics view (top-line totals + top 5 customers).
- A README and seed script that let a reviewer run everything in minutes.

**Non-goals (this version)**
- Authentication / multi-user accounts / roles.
- Payments, PDF invoice generation, emailing, reminders.
- Customer CRUD (the 61 seeded customers are fixed; invoices attach to existing customers).
- Editing the immutable invoice identifier after creation.

## 3. Users

A single internal **finance / operations user** who needs to see what's been billed, what's outstanding, and per-customer history, and to create or correct invoices. No public/customer-facing surface.

## 4. Scope — screens

Four screens, matching the wireframes:

1. **Invoice list dashboard** — the home screen; a table of all invoices with search, filters, sort, and pagination.
2. **Customer profile** — one customer's company, summary metrics, status breakdown, and full invoice history.
3. **Create / edit invoice** — a modal form; company auto-fills from the selected customer; tax and total are computed.
4. **Summary / analytics** — top-line totals (billed, tax, # invoices, # customers) and top 5 customers by value.

## 5. Functional requirements

Each story lists acceptance criteria (AC) that double as test cases.

### F1 — Invoice list dashboard
> As a user, I can browse all invoices and narrow them down quickly.

- **AC1** Table shows: invoice ID, customer, amount, tax %, total, status. (Wireframe also implies issue/due dates are available.)
- **AC2** Results are **paginated** — default 20 per page; UI shows "Showing X–Y of N" and page controls.
- **AC3** **Sortable** by **amount** and **due date**, ascending and descending.
- **AC4** **Filterable** by **status**, **customer**, **issue date** (single date or range), and **due date** (single date or range). Filters combine (AND).
- **AC5** **Search** box matches invoice ID or customer name (case-insensitive, partial).
- **AC6** Filtering/sorting/searching is done **server-side** (the client must never fetch all 2,000 rows to filter locally).
- **AC7** "New invoice" opens the create modal (F3).

### F2 — Customer profile
> As a user, given a customer, I can see their company, history, and totals.

- **AC1** Shows customer name + company.
- **AC2** Metric cards: **total billed**, **total tax**, **outstanding**, **# invoices**.
- **AC3** Count breakdown by status (Paid / Unpaid / Overdue / Draft, plus Sent / Void).
- **AC4** Full **invoice history** for that customer (paginated, reusing the table).
- **AC5** Metrics are computed server-side via aggregation, not in the browser.

### F3 — Create / edit invoice
> As a user, I can create a new invoice or edit an existing one.

- **AC1** Fields: customer (select existing), company (**auto-filled, read-only** from the chosen customer), amount, tax rate (0/3/5/18/28), issue date, due date, status.
- **AC2** **Tax and total are computed** — shown live in the form and authoritatively recomputed on the server. Client-sent tax/total are ignored.
- **AC3** On create, a unique invoice ID is generated server-side (format `INV-#######`).
- **AC4** Validation: required fields present; amount ≥ 0; tax rate is one of the allowed values; status is a valid value; due date ≥ issue date.
- **AC5** Edit pre-fills the form and updates the existing record; tax/total recompute on save.
- **AC6** Cancel discards changes; Save persists and refreshes the affected views.

### F4 — Summary / analytics
> As a user, I can see the health of billing at a glance.

- **AC1** Cards: **total billed**, **total tax**, **# invoices** (2,000), **# customers** (61).
- **AC2** **Top 5 customers by value**, shown as a ranked bar list.
- **AC3** All figures come from server-side aggregation.

## 6. Data (high level)

Seed: `seed-data.json`, an array of 2,000 invoice objects. Each invoice carries `invoiceId, customer, company, amount, taxRate, tax, total, status, issueDate, dueDate`. Customer↔company is strictly 1:1. Status is one of `Sent | Unpaid | Overdue | Paid | Void | Draft`. Full field definitions, the chosen schema, and modeling rationale live in [`TRD.md`](./TRD.md).

## 7. Definition of done

Maps to the assignment's deliverables and rubric.

- [ ] Git repo containing backend + frontend.
- [ ] Mongoose models with documented modeling rationale (in README).
- [ ] Seed script that loads `seed-data.json` into MongoDB, with run steps in README.
- [ ] All of F1–F4 working against the real API.
- [ ] README: setup, run instructions, data-modeling rationale, assumptions.
- [ ] _Stretch:_ Docker Compose (Mongo + API + FE).
- [ ] _Stretch:_ unit/integration tests.

## 8. Out of scope / future

Auth & roles; payment capture; PDF export & email; recurring invoices; customer management UI; audit log; soft-delete history; currency support beyond a single implied currency.

## 9. Assumptions & open questions

Decisions taken where the spec is silent are recorded in [`TRD.md` §"Assumptions"](./TRD.md). The notable ones a reviewer should know up front:

- **"Outstanding"** = sum of `total` for invoices with status in `{Sent, Unpaid, Overdue}`.
- **"Total billed" / "Total tax"** on the summary = sum over **all** invoices (matches the dataset's headline figures and the wireframe's "2,000 invoices"); the exclusion rule is isolated to one aggregation stage so it's trivial to change.
- New invoices attach to an **existing** customer (no customer creation flow).
- A single implied currency; money stored as a 2-decimal number (see TRD for the production caveat).
