# TRD — Invoice Management Dashboard

| | |
|---|---|
| **Status** | Draft v1 |
| **Date** | 2026-06-07 |
| **Related** | [`PRD.md`](./PRD.md) · [`IMPLEMENTATION-PLAN.md`](./IMPLEMENTATION-PLAN.md) |

This document is the technical source of truth. Sections §3 (data model) and §9 (assumptions) are the basis for the README's "data-modeling rationale" and "assumptions" sections required by the assignment.

---

## 1. Architecture

```mermaid
flowchart LR
    FE["React SPA<br/>(Vite + React Router)"] -- "REST / JSON" --> API["Node + Express API"]
    API -- "Mongoose" --> DB[("MongoDB")]
    SEED["seed script"] -- "ingest seed-data.json" --> DB
```

Three deployable units (each a Docker Compose service for the stretch goal): the React frontend, the Express API, and MongoDB. The seed script is a one-off task run against the DB before first use.

## 2. Tech stack & rationale

| Layer | Choice | Why |
|---|---|---|
| Frontend | **React + Vite** | Required (React). Vite for fast dev/build. |
| Routing | **React Router** | Three routes: dashboard, customer profile, summary. |
| Server state | **TanStack Query** + **Axios** | Pagination, caching, refetch-on-mutation map perfectly to query/mutation hooks; avoids hand-rolled fetch/loading state. |
| Backend | **Node + Express** | Required (Node). Express keeps the surface small; Nest is equally acceptable but heavier for this scope. |
| ODM | **Mongoose** | Required. Schemas, validation, hooks, populate, aggregation. |
| Database | **MongoDB** | Required. |
| Validation | **Zod** (or express-validator) | Validate request bodies/queries at the edge; Zod schemas can be shared with the FE. |
| Tests | **Jest + Supertest + mongodb-memory-server** (BE), **Vitest + React Testing Library** (FE) | In-memory Mongo means API tests need no running database. |

All choices are swappable; record any change as an ADR (§8).

## 3. Data model

### 3.1 Seed data characteristics (verified against `seed-data.json`)

| Property | Finding |
|---|---|
| Records | 2,000 invoices, all with identical shape, **no nulls** |
| Customers / companies | 61 / 61, **strict 1:1** (0 customers map to >1 company; 0 companies map to >1 customer) |
| `invoiceId` | Unique; format `INV-` + 7 digits |
| `tax` | Equals `round(amount × taxRate / 100, 2)` for **all** rows |
| `total` | Equals `round(amount + tax, 2)` for **all** rows |
| `taxRate` | Only `{0, 3, 5, 18, 28}` |
| `status` | All 6 values present, roughly even |
| Dates | All valid `YYYY-MM-DD`; every `dueDate ≥ issueDate` |
| Ranges | amount 53.08–4,991.90; issueDate 2025-06-01 → 2026-06-03; dueDate 2026-06-01 → 2026-07-20 |

### 3.2 Modeling decision

**Two collections: `Customer` and `Invoice`, with `Invoice.customer` referencing `Customer`.**

```mermaid
erDiagram
    CUSTOMER ||--o{ INVOICE : "has many"
    CUSTOMER {
        ObjectId _id
        string name "unique"
        string company "unique (1:1 with customer)"
    }
    INVOICE {
        ObjectId _id
        string invoiceId "unique"
        ObjectId customer "ref Customer"
        number amount
        number taxRate "enum 0,3,5,18,28"
        number tax "computed"
        number total "computed"
        string status "enum"
        date issueDate
        date dueDate
    }
```

**Rationale (for the README):**
- The seed is denormalized (customer + company repeated on every invoice). A customer has **many** invoices, so the relationship from the customer's side is **1:many** → invoices reference a customer rather than embedding, giving a single source of truth, cheap per-customer aggregation, and a natural customer-profile query.
- `company` lives **on the customer**, not in its own collection, because customer↔company is strictly **1:1** (verified above). A separate `Company` collection would add a join for zero benefit. _If the relationship were 1:many (one company, many customers) we would extract a `Company` collection — this is the one assumption that would change the model._
- `tax` and `total` are **stored** (for fast sort/aggregation and to honor the seed's contract) but treated as **derived**: `amount` and `taxRate` are the source of truth and the server recomputes tax/total on every write (§6). This avoids drift while keeping reads cheap.

### 3.3 Mongoose schemas

```js
// models/customer.js
const customerSchema = new mongoose.Schema({
  name:    { type: String, required: true, unique: true, trim: true },
  company: { type: String, required: true, unique: true, trim: true },
}, { timestamps: true });
```

```js
// models/invoice.js
const TAX_RATES = [0, 3, 5, 18, 28];
const STATUSES  = ['Sent', 'Unpaid', 'Overdue', 'Paid', 'Void', 'Draft'];

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

const invoiceSchema = new mongoose.Schema({
  invoiceId: { type: String, required: true, unique: true, trim: true },
  customer:  { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
  amount:    { type: Number, required: true, min: 0 },
  taxRate:   { type: Number, required: true, enum: TAX_RATES },
  tax:       { type: Number, min: 0 },
  total:     { type: Number, min: 0 },
  status:    { type: String, required: true, enum: STATUSES, default: 'Draft', index: true },
  issueDate: { type: Date, required: true, index: true },
  dueDate:   { type: Date, required: true, index: true },
}, { timestamps: true });

// Source of truth = amount + taxRate. Always recompute; never trust client tax/total.
invoiceSchema.pre('validate', function (next) {
  if (this.amount != null && this.taxRate != null) {
    this.tax   = round2(this.amount * this.taxRate / 100);
    this.total = round2(this.amount + this.tax);
  }
  next();
});

// dueDate must not precede issueDate
invoiceSchema.pre('validate', function (next) {
  if (this.issueDate && this.dueDate && this.dueDate < this.issueDate) {
    return next(new Error('dueDate must be on or after issueDate'));
  }
  next();
});

// Compound indexes for common filter+sort combinations
invoiceSchema.index({ status: 1, dueDate: 1 });
invoiceSchema.index({ customer: 1, issueDate: -1 });
```

## 4. API contract

Base path `/api`. All responses JSON. Errors use a consistent envelope: `{ "error": { "message": string, "details"?: any } }`.

### `GET /api/invoices` — list (paginate / sort / filter / search)

| Query param | Type | Default | Notes |
|---|---|---|---|
| `page` | int | 1 | |
| `limit` | int | 20 | capped at 100 |
| `sortBy` | enum | `issueDate` | allowed: `amount`, `dueDate`, `total`, `issueDate` (assignment requires amount + dueDate) |
| `sortOrder` | enum | `desc` | `asc` \| `desc` |
| `status` | string | — | one of the 6 (or comma-separated for multi) |
| `customer` | string | — | customer `_id` |
| `search` | string | — | matches `invoiceId` OR customer name, case-insensitive partial |
| `issueDateFrom` / `issueDateTo` | date | — | inclusive range (either bound optional) |
| `dueDateFrom` / `dueDateTo` | date | — | inclusive range |

**Response**
```json
{
  "data": [
    {
      "_id": "…", "invoiceId": "INV-6598015",
      "customer": { "_id": "…", "name": "Sara Mukherjee", "company": "Dabur India" },
      "amount": 1826.17, "taxRate": 18, "tax": 328.71, "total": 2154.88,
      "status": "Sent", "issueDate": "2025-07-12", "dueDate": "2026-07-15"
    }
  ],
  "pagination": { "page": 1, "limit": 20, "total": 2000, "totalPages": 100 }
}
```
Implementation note: `search` resolves matching customer `_id`s first (only 61 customers), then queries `{ $or: [{ invoiceId: regex }, { customer: { $in: ids } }] }`. Customer is populated with `name company` only.

### `POST /api/invoices` — create
```json
// request
{ "customer": "<customerId>", "amount": 1826.17, "taxRate": 18,
  "issueDate": "2025-07-12", "dueDate": "2026-07-15", "status": "Draft" }
```
- Server **ignores** any client-sent `tax`, `total`, `invoiceId`.
- Server generates a unique `invoiceId` and computes `tax`/`total`.
- `201 Created` → created invoice (customer populated).

### `GET /api/invoices/:id` — single
Returns one invoice (customer populated). `404` if not found.

### `PATCH /api/invoices/:id` — edit
Editable: `customer`, `amount`, `taxRate`, `issueDate`, `dueDate`, `status`. `tax`/`total` recomputed. Returns updated invoice. `404` if not found.

### `DELETE /api/invoices/:id` — _optional_
Hard delete. Recommended business alternative is **voiding** (edit `status` → `Void`); prefer that in the UI.

### `GET /api/customers` — list (for the form's customer picker)
Optional `?search=`. Returns `[{ "_id", "name", "company" }]` (61 small docs; no pagination needed).

### `GET /api/customers/:id` — profile + metrics
```json
{
  "customer": { "_id": "…", "name": "…", "company": "…" },
  "metrics": {
    "totalBilled": 184213.55, "totalTax": 24117.10, "outstanding": 58210.00,
    "invoiceCount": 33,
    "statusBreakdown": { "Sent": 5, "Unpaid": 6, "Overdue": 4, "Paid": 12, "Void": 3, "Draft": 3 }
  }
}
```

### `GET /api/customers/:id/invoices` — that customer's history
Same query params and response shape as `GET /api/invoices`, scoped to the customer (reuse the list machinery with a forced `customer` filter).

### `GET /api/summary` — analytics
```json
{
  "totals": { "totalBilled": 5590436.07, "totalTax": 718233.10, "invoiceCount": 2000, "customerCount": 61 },
  "topCustomers": [
    { "customerId": "…", "name": "…", "company": "…", "totalBilled": 184213.55, "invoiceCount": 33 }
  ]
}
```
`topCustomers` is the top 5 by `totalBilled`. See §9 for what `totalBilled` includes.

## 5. Validation rules

- `amount`: number ≥ 0, required.
- `taxRate`: required, must be in `{0,3,5,18,28}`.
- `status`: required, must be in the 6-value enum.
- `issueDate`, `dueDate`: required, valid dates; `dueDate ≥ issueDate`.
- `customer`: required, must reference an existing customer (validate the ObjectId exists).
- `tax`, `total`, `invoiceId` on writes: rejected/ignored (server-owned).
- Validate **query params** too (clamp `limit`, whitelist `sortBy`/`status`).

## 6. Business rules

- **Money is server-owned.** `tax = round(amount × taxRate/100, 2)`, `total = round(amount + tax, 2)`, recomputed on every create/edit via the schema hook. The client may compute the same values for live preview, but the server value wins.
- **invoiceId generation:** `INV-` + a random 7-digit number; the unique index rejects collisions, so retry on duplicate-key error (≤ a few attempts). _Alternative:_ an atomic counter document (`findOneAndUpdate({_id:'invoice'}, {$inc:{seq:1}})`).
- **Outstanding** = Σ `total` where `status ∈ {Sent, Unpaid, Overdue}`.
- **Status semantics:** `Draft` = not issued; `Sent`/`Unpaid`/`Overdue` = issued & owed; `Paid` = settled; `Void` = cancelled.

## 7. Non-functional requirements

- **Performance:** all list/filter/sort/aggregate operations run in MongoDB (never load all rows into Node). Indexes per §3.3 cover the required filter+sort paths. Use `.lean()` for read-only list queries.
- **Pagination is mandatory** on any list endpoint; default 20, hard cap 100.
- **Error handling:** central Express error middleware; validation → `400`, not-found → `404`, unexpected → `500`; never leak stack traces in responses.
- **Consistency:** single response envelope for data and for errors (see §4).
- **CORS:** enable for the frontend origin in dev.
- **Config:** Mongo URI and ports via environment variables (`.env`, documented in README).

## 8. Key decisions (ADRs)

**ADR-001 — Reference customer instead of embedding.** Customer↔invoice is 1:many and we need per-customer aggregation + a profile view. Embedding invoices in a customer doc would bloat documents and complicate the global invoice table. → `Invoice.customer` is an ObjectId ref.

**ADR-002 — `company` on `Customer`, no `Company` collection.** Strict 1:1 (verified). A separate collection adds a join with no upside. Revisit only if a company can have multiple customers.

**ADR-003 — Store computed `tax`/`total`, but derive on write.** Storing enables index-backed sort/aggregation and matches the seed; recomputing on every write (from `amount`+`taxRate`) prevents drift and ignores tampered client values.

**ADR-004 — Populate over denormalizing customer name.** At 2,000 rows, `populate('customer','name company')` (or `$lookup`) is cheap and avoids update anomalies on rename. Denormalizing `customerName` onto invoices is a documented future optimization if list latency ever matters.

**ADR-005 — Money as `Number`.** The seed uses 2-decimal floats and tax math is round-to-cents; `Number` matches it and keeps the code simple. _Production caveat:_ a real finance system should use integer cents or `Decimal128` to avoid float rounding error — noted but out of scope.

## 9. Seed / ingestion

1. Connect to Mongo.
2. **Upsert customers:** derive the 61 unique `{customer, company}` pairs from the seed and insert into `Customer`; build a `name → _id` map.
3. **Insert invoices:** map each seed record's `customer` string to its `_id`, parse dates to `Date`, and insert. Let the schema hook recompute `tax`/`total` (or trust the seed's values — they match exactly).
4. Make it **idempotent**: clear both collections first (or upsert) so re-running is safe.
5. Log counts at the end (expect 61 customers, 2,000 invoices). Document the run command in the README.

## 10. Testing strategy (stretch)

**Backend (Jest + Supertest + mongodb-memory-server)**
- Unit: `round2` / tax+total computation; invoiceId generator uniqueness.
- Integration: list pagination math; each filter (status, customer, issue/due ranges); sort by amount & dueDate both directions; search by invoiceId and by customer name; create ignores client tax/total and computes correctly; edit recomputes; `dueDate < issueDate` rejected; customer-profile metrics (esp. `outstanding`); summary totals + top-5 ordering.

**Frontend (Vitest + RTL)**
- Table renders rows + pagination; changing a filter/sort triggers the right query.
- Form validation (required, amount ≥ 0, tax-rate options); live tax/total preview; company auto-fills on customer select.

## 11. Docker Compose (stretch)

Services: `mongo` (with a named volume), `api` (`depends_on: mongo`, env `MONGO_URI`), `frontend` (`depends_on: api`, env API base URL). Document a one-shot `seed` step (a profile/override service or `docker compose run api npm run seed`). One `docker compose up` should bring up a working app.

## 12. Assumptions (consolidated — mirror into README)

1. **Outstanding** = Σ `total` for `{Sent, Unpaid, Overdue}`.
2. **Total billed / Total tax** (summary) = Σ over **all** invoices, to match the dataset's headline figures and the wireframe's "2,000 invoices". The set is defined in a single aggregation `$match`, so excluding `Draft`/`Void` is a one-line change if preferred.
3. **Top customers "by value"** ranks by total billed (same definition as #2).
4. New invoices attach to an **existing** customer; no customer-creation flow.
5. **Single currency**, unspecified; amounts are plain 2-decimal numbers (see ADR-005).
6. `invoiceId` is immutable after creation and server-generated.
7. Seed `tax`/`total` are authoritative-equal to the computed values (verified), so the seed can trust either.
