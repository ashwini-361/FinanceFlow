'use strict';
const request = require('supertest');
const app     = require('../src/app');
const { dbConnect, dbDisconnect, seedFixture } = require('./helpers');

beforeAll(dbConnect);
afterAll(dbDisconnect);
beforeEach(seedFixture);

// Fixture totals:
//   Alice 4265 + Bob 1059 + Carol 118 = 5442 totalBilled
//   Alice 765  + Bob 9    + Carol 18  = 792  totalTax
//   6 invoices, 3 customers
//   topCustomers order: Alice (4265) → Bob (1059) → Carol (118)

describe('GET /api/summary', () => {
  test('invoiceCount and customerCount are correct', async () => {
    const res = await request(app).get('/api/summary');
    expect(res.status).toBe(200);
    expect(res.body.totals.invoiceCount).toBe(6);
    expect(res.body.totals.customerCount).toBe(3);
  });

  test('totalBilled = sum of all invoice totals', async () => {
    const res = await request(app).get('/api/summary');
    // 1180 + 525 + 2560 + 750 + 309 + 118 = 5442
    expect(res.body.totals.totalBilled).toBe(5442);
  });

  test('totalTax = sum of all invoice taxes', async () => {
    const res = await request(app).get('/api/summary');
    // 180 + 25 + 560 + 0 + 9 + 18 = 792
    expect(res.body.totals.totalTax).toBe(792);
  });

  test('topCustomers has at most 5 entries (3 with this fixture)', async () => {
    const res = await request(app).get('/api/summary');
    expect(res.body.topCustomers.length).toBeLessThanOrEqual(5);
    expect(res.body.topCustomers.length).toBe(3);
  });

  test('topCustomers sorted strictly descending by totalBilled', async () => {
    const res = await request(app).get('/api/summary');
    const billings = res.body.topCustomers.map((c) => c.totalBilled);
    expect(billings).toEqual([...billings].sort((a, b) => b - a));
  });

  test('top customer is Alice (highest totalBilled = 4265)', async () => {
    const res = await request(app).get('/api/summary');
    expect(res.body.topCustomers[0].name).toBe('Alice Test');
    expect(res.body.topCustomers[0].totalBilled).toBe(4265);
    expect(res.body.topCustomers[0].company).toBe('AliceCo');
  });

  test('each topCustomer has required fields', async () => {
    const res = await request(app).get('/api/summary');
    res.body.topCustomers.forEach((c) => {
      expect(c).toHaveProperty('customerId');
      expect(c).toHaveProperty('name');
      expect(c).toHaveProperty('company');
      expect(c).toHaveProperty('totalBilled');
      expect(c).toHaveProperty('invoiceCount');
    });
  });
});
