'use strict';
const request = require('supertest');
const mongoose = require('mongoose');
const app      = require('../src/app');
const Customer = require('../src/models/customer');
const { dbConnect, dbDisconnect, seedFixture } = require('./helpers');

let aliceId, bobId;

beforeAll(dbConnect);
afterAll(dbDisconnect);

beforeEach(async () => {
  const { idMap } = await seedFixture();
  aliceId = idMap['Alice Test'].toString();
  bobId   = idMap['Bob Test'].toString();
});

// ── GET /api/invoices — list ──────────────────────────────────────────────────

describe('GET /api/invoices — pagination', () => {
  test('default: 6 items, correct pagination block', async () => {
    const res = await request(app).get('/api/invoices');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(6);
    expect(res.body.pagination).toMatchObject({ page: 1, limit: 20, total: 6, totalPages: 1 });
  });

  test('limit=2 page=1 returns 2 items', async () => {
    const res = await request(app).get('/api/invoices?limit=2&page=1');
    expect(res.body.data).toHaveLength(2);
    expect(res.body.pagination).toMatchObject({ page: 1, limit: 2, total: 6, totalPages: 3 });
  });

  test('limit=2 page=3 returns the last 2 items', async () => {
    const res = await request(app).get('/api/invoices?limit=2&page=3');
    expect(res.body.data).toHaveLength(2);
    expect(res.body.pagination.page).toBe(3);
  });

  test('limit is capped at 100', async () => {
    const res = await request(app).get('/api/invoices?limit=999');
    expect(res.body.pagination.limit).toBe(100);
  });
});

describe('GET /api/invoices — filters', () => {
  test('status=Sent returns only Sent invoices', async () => {
    const res = await request(app).get('/api/invoices?status=Sent');
    expect(res.body.pagination.total).toBe(1);
    expect(res.body.data[0].status).toBe('Sent');
  });

  test('status=Paid,Void returns both statuses', async () => {
    const res = await request(app).get('/api/invoices?status=Paid,Void');
    expect(res.body.pagination.total).toBe(2);
    expect(res.body.data.map((i) => i.status).sort()).toEqual(['Paid', 'Void']);
  });

  test('invalid status returns 400', async () => {
    const res = await request(app).get('/api/invoices?status=Bogus');
    expect(res.status).toBe(400);
  });

  test('customer filter returns only that customer\'s invoices', async () => {
    const res = await request(app).get(`/api/invoices?customer=${aliceId}`);
    expect(res.body.pagination.total).toBe(3);
    res.body.data.forEach((inv) => expect(inv.customer.name).toBe('Alice Test'));
  });

  test('issueDateFrom filters correctly (on or after 2025-04-01 → 3 invoices)', async () => {
    const res = await request(app).get('/api/invoices?issueDateFrom=2025-04-01');
    expect(res.body.pagination.total).toBe(3); // Apr, May, Jun
  });

  test('issueDateTo filters correctly (on or before 2025-02-01 → 2 invoices)', async () => {
    const res = await request(app).get('/api/invoices?issueDateTo=2025-02-01');
    expect(res.body.pagination.total).toBe(2); // Jan, Feb
  });

  test('dueDateFrom=2025-05-01 returns 3 invoices', async () => {
    const res = await request(app).get('/api/invoices?dueDateFrom=2025-05-01');
    expect(res.body.pagination.total).toBe(3); // May, Jun, Jul due dates
  });

  test('dueDateTo=2025-03-01 returns 2 invoices', async () => {
    const res = await request(app).get('/api/invoices?dueDateTo=2025-03-01');
    expect(res.body.pagination.total).toBe(2); // Feb, Mar due dates
  });
});

describe('GET /api/invoices — sort', () => {
  test('sortBy=amount asc: ascending order', async () => {
    const res = await request(app).get('/api/invoices?sortBy=amount&sortOrder=asc');
    const amounts = res.body.data.map((i) => i.amount);
    expect(amounts).toEqual([...amounts].sort((a, b) => a - b));
    expect(amounts[0]).toBe(100);
    expect(amounts[amounts.length - 1]).toBe(2000);
  });

  test('sortBy=amount desc: descending order', async () => {
    const res = await request(app).get('/api/invoices?sortBy=amount&sortOrder=desc');
    const amounts = res.body.data.map((i) => i.amount);
    expect(amounts).toEqual([...amounts].sort((a, b) => b - a));
    expect(amounts[0]).toBe(2000);
  });

  test('sortBy=dueDate asc: earliest first', async () => {
    const res = await request(app).get('/api/invoices?sortBy=dueDate&sortOrder=asc');
    const dates = res.body.data.map((i) => i.dueDate);
    expect(dates[0]).toContain('2025-02'); // earliest dueDate
    expect(dates[dates.length - 1]).toContain('2025-07');
  });

  test('sortBy=dueDate desc: latest first', async () => {
    const res = await request(app).get('/api/invoices?sortBy=dueDate&sortOrder=desc');
    const dates = res.body.data.map((i) => i.dueDate);
    expect(dates[0]).toContain('2025-07');
  });
});

describe('GET /api/invoices — search', () => {
  test('search by exact invoiceId returns 1 result', async () => {
    const res = await request(app).get('/api/invoices?search=INV-T000001');
    expect(res.body.pagination.total).toBe(1);
    expect(res.body.data[0].invoiceId).toBe('INV-T000001');
  });

  test('search by partial invoiceId returns matching invoices', async () => {
    const res = await request(app).get('/api/invoices?search=INV-T0000');
    expect(res.body.pagination.total).toBe(6);
  });

  test('search by customer name returns all their invoices', async () => {
    const res = await request(app).get('/api/invoices?search=Alice+Test');
    expect(res.body.pagination.total).toBe(3);
    res.body.data.forEach((inv) => expect(inv.customer.name).toBe('Alice Test'));
  });

  test('search by partial customer name (case-insensitive)', async () => {
    const res = await request(app).get('/api/invoices?search=alice');
    expect(res.body.pagination.total).toBe(3);
  });

  test('search with no match returns 0 results', async () => {
    const res = await request(app).get('/api/invoices?search=NOMATCH99');
    expect(res.body.pagination.total).toBe(0);
  });
});

// ── GET /api/invoices/:id ─────────────────────────────────────────────────────

describe('GET /api/invoices/:id', () => {
  test('returns correct invoice with populated customer', async () => {
    const list = await request(app).get('/api/invoices?search=INV-T000001');
    const id   = list.body.data[0]._id;
    const res  = await request(app).get(`/api/invoices/${id}`);
    expect(res.status).toBe(200);
    expect(res.body.data.invoiceId).toBe('INV-T000001');
    expect(res.body.data.customer.name).toBe('Alice Test');
  });

  test('non-existent id returns 404', async () => {
    const res = await request(app).get('/api/invoices/000000000000000000000000');
    expect(res.status).toBe(404);
    expect(res.body.error.message).toMatch(/not found/i);
  });
});

// ── POST /api/invoices ────────────────────────────────────────────────────────

describe('POST /api/invoices', () => {
  test('201: server ignores client tax/total/invoiceId and computes correctly', async () => {
    const res = await request(app)
      .post('/api/invoices')
      .send({
        customer:  aliceId,
        amount:    1000,
        taxRate:   18,
        issueDate: '2025-08-01',
        dueDate:   '2025-09-01',
        // These must be ignored:
        tax:       999,
        total:     1,
        invoiceId: 'INV-FAKE',
      });
    expect(res.status).toBe(201);
    expect(res.body.data.tax).toBe(180);
    expect(res.body.data.total).toBe(1180);
    expect(res.body.data.invoiceId).not.toBe('INV-FAKE');
    expect(res.body.data.invoiceId).toMatch(/^INV-\d{7}$/);
    expect(res.body.data.customer.name).toBe('Alice Test');
  });

  test('invoiceId has format INV-#######', async () => {
    const res = await request(app)
      .post('/api/invoices')
      .send({ customer: aliceId, amount: 200, taxRate: 5, issueDate: '2025-08-01', dueDate: '2025-09-01' });
    expect(res.body.data.invoiceId).toMatch(/^INV-\d{7}$/);
  });

  test('taxRate=0 → tax=0, total=amount', async () => {
    const res = await request(app)
      .post('/api/invoices')
      .send({ customer: bobId, amount: 500, taxRate: 0, issueDate: '2025-08-01', dueDate: '2025-09-01' });
    expect(res.status).toBe(201);
    expect(res.body.data.tax).toBe(0);
    expect(res.body.data.total).toBe(500);
  });

  test('invalid taxRate returns 400', async () => {
    const res = await request(app)
      .post('/api/invoices')
      .send({ customer: aliceId, amount: 100, taxRate: 7, issueDate: '2025-08-01', dueDate: '2025-09-01' });
    expect(res.status).toBe(400);
  });

  test('invalid status returns 400', async () => {
    const res = await request(app)
      .post('/api/invoices')
      .send({ customer: aliceId, amount: 100, taxRate: 5, issueDate: '2025-08-01', dueDate: '2025-09-01', status: 'Maybe' });
    expect(res.status).toBe(400);
  });

  test('dueDate before issueDate returns 400', async () => {
    const res = await request(app)
      .post('/api/invoices')
      .send({ customer: aliceId, amount: 100, taxRate: 5, issueDate: '2025-09-01', dueDate: '2025-08-01' });
    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(/dueDate/i);
  });

  test('non-existent customer returns 400', async () => {
    const res = await request(app)
      .post('/api/invoices')
      .send({ customer: '000000000000000000000000', amount: 100, taxRate: 5, issueDate: '2025-08-01', dueDate: '2025-09-01' });
    expect(res.status).toBe(400);
  });

  test('missing required fields returns 400', async () => {
    const res = await request(app).post('/api/invoices').send({ amount: 100 });
    expect(res.status).toBe(400);
  });
});

// ── PATCH /api/invoices/:id ───────────────────────────────────────────────────

describe('PATCH /api/invoices/:id', () => {
  let invoiceId;

  beforeEach(async () => {
    const res = await request(app).get('/api/invoices?search=INV-T000001');
    invoiceId = res.body.data[0]._id;
  });

  test('changing amount recomputes tax and total', async () => {
    const res = await request(app).patch(`/api/invoices/${invoiceId}`).send({ amount: 2000 });
    expect(res.status).toBe(200);
    // amount=2000, taxRate=18 → tax=360, total=2360
    expect(res.body.data.amount).toBe(2000);
    expect(res.body.data.tax).toBe(360);
    expect(res.body.data.total).toBe(2360);
  });

  test('changing taxRate recomputes tax and total', async () => {
    const res = await request(app).patch(`/api/invoices/${invoiceId}`).send({ taxRate: 5 });
    expect(res.status).toBe(200);
    // amount=1000, taxRate=5 → tax=50, total=1050
    expect(res.body.data.taxRate).toBe(5);
    expect(res.body.data.tax).toBe(50);
    expect(res.body.data.total).toBe(1050);
  });

  test('dueDate before issueDate returns 400', async () => {
    const res = await request(app)
      .patch(`/api/invoices/${invoiceId}`)
      .send({ issueDate: '2025-09-01', dueDate: '2025-08-01' });
    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe('dueDate must be on or after issueDate');
  });

  test('non-existent id returns 404', async () => {
    const res = await request(app).patch('/api/invoices/000000000000000000000000').send({ amount: 500 });
    expect(res.status).toBe(404);
  });
});
