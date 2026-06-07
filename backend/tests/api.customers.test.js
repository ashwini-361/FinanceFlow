'use strict';
const request = require('supertest');
const app     = require('../src/app');
const { dbConnect, dbDisconnect, seedFixture } = require('./helpers');

let aliceId, bobId, carolId;

beforeAll(dbConnect);
afterAll(dbDisconnect);

beforeEach(async () => {
  const { idMap } = await seedFixture();
  aliceId = idMap['Alice Test'].toString();
  bobId   = idMap['Bob Test'].toString();
  carolId = idMap['Carol Test'].toString();
});

// ── GET /api/customers ────────────────────────────────────────────────────────

describe('GET /api/customers', () => {
  test('returns all 3 customers with _id, name, company', async () => {
    const res = await request(app).get('/api/customers');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(3);
    res.body.data.forEach((c) => {
      expect(c).toHaveProperty('_id');
      expect(c).toHaveProperty('name');
      expect(c).toHaveProperty('company');
    });
  });

  test('?search= filters by name (case-insensitive partial)', async () => {
    const res = await request(app).get('/api/customers?search=alice');
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].name).toBe('Alice Test');
  });

  test('?search= with no match returns empty array', async () => {
    const res = await request(app).get('/api/customers?search=NOMATCH');
    expect(res.body.data).toHaveLength(0);
  });
});

// ── GET /api/customers/:id ────────────────────────────────────────────────────

describe('GET /api/customers/:id — profile metrics', () => {
  test('non-existent customer returns 404', async () => {
    const res = await request(app).get('/api/customers/000000000000000000000000');
    expect(res.status).toBe(404);
  });

  test('Alice: invoiceCount=3, breakdown sums to invoiceCount', async () => {
    const res = await request(app).get(`/api/customers/${aliceId}`);
    expect(res.status).toBe(200);
    const { metrics } = res.body;
    expect(metrics.invoiceCount).toBe(3);
    const breakdownSum = Object.values(metrics.statusBreakdown).reduce((s, n) => s + n, 0);
    expect(breakdownSum).toBe(metrics.invoiceCount);
  });

  test('Alice: totalBilled = sum of all three invoice totals', async () => {
    const res = await request(app).get(`/api/customers/${aliceId}`);
    // Sent(1180) + Paid(525) + Overdue(2560) = 4265
    expect(res.body.metrics.totalBilled).toBe(4265);
  });

  test('Alice: outstanding = Sent + Overdue only (excludes Paid)', async () => {
    const res = await request(app).get(`/api/customers/${aliceId}`);
    // Sent(1180) + Overdue(2560) = 3740; Paid(525) excluded
    expect(res.body.metrics.outstanding).toBe(3740);
  });

  test('Alice: statusBreakdown reflects correct per-status counts', async () => {
    const res = await request(app).get(`/api/customers/${aliceId}`);
    expect(res.body.metrics.statusBreakdown).toMatchObject({
      Sent: 1, Paid: 1, Overdue: 1, Unpaid: 0, Void: 0, Draft: 0,
    });
  });

  test('Bob: outstanding = Unpaid only (excludes Void)', async () => {
    const res = await request(app).get(`/api/customers/${bobId}`);
    // Unpaid(750); Void(309) excluded
    expect(res.body.metrics.outstanding).toBe(750);
  });

  test('Carol: outstanding = 0 (only Draft status)', async () => {
    const res = await request(app).get(`/api/customers/${carolId}`);
    expect(res.body.metrics.outstanding).toBe(0);
  });

  test('all 6 status keys present in breakdown (zero-filled)', async () => {
    const res = await request(app).get(`/api/customers/${carolId}`);
    const keys = Object.keys(res.body.metrics.statusBreakdown).sort();
    expect(keys).toEqual(['Draft', 'Overdue', 'Paid', 'Sent', 'Unpaid', 'Void'].sort());
  });
});

// ── GET /api/customers/:id/invoices ───────────────────────────────────────────

describe('GET /api/customers/:id/invoices', () => {
  test('returns only Alice\'s invoices', async () => {
    const res = await request(app).get(`/api/customers/${aliceId}/invoices`);
    expect(res.status).toBe(200);
    expect(res.body.pagination.total).toBe(3);
    res.body.data.forEach((inv) => expect(inv.customer.name).toBe('Alice Test'));
  });

  test('sort and filter work the same as /api/invoices', async () => {
    const res = await request(app).get(`/api/customers/${aliceId}/invoices?sortBy=amount&sortOrder=asc`);
    const amounts = res.body.data.map((i) => i.amount);
    expect(amounts).toEqual([...amounts].sort((a, b) => a - b));
  });

  test('status filter scoped to customer', async () => {
    const res = await request(app).get(`/api/customers/${aliceId}/invoices?status=Overdue`);
    expect(res.body.pagination.total).toBe(1);
    expect(res.body.data[0].status).toBe('Overdue');
  });

  test('non-existent customer returns 404', async () => {
    const res = await request(app).get('/api/customers/000000000000000000000000/invoices');
    expect(res.status).toBe(404);
  });
});
