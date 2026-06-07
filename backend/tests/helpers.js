'use strict';
const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const Customer = require('../src/models/customer');
const Invoice  = require('../src/models/invoice');

let mongod;

async function dbConnect() {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
}

async function dbDisconnect() {
  await mongoose.connection.close();   // closes all pooled connections cleanly
  await mongod.stop();
}

// ── Fixture ───────────────────────────────────────────────────────────────────
// 3 customers, 6 invoices — covers every filter/sort/search/metric case.
//
// Alice: Sent(1180) + Paid(525) + Overdue(2560) → totalBilled=4265, outstanding=3740
// Bob:   Unpaid(750) + Void(309)                 → totalBilled=1059, outstanding=750
// Carol: Draft(118)                              → totalBilled=118,  outstanding=0

const FIXTURE_CUSTOMERS = [
  { name: 'Alice Test', company: 'AliceCo' },
  { name: 'Bob Test',   company: 'BobCo'   },
  { name: 'Carol Test', company: 'CarolCo' },
];

function makeInvoices(idMap) {
  return [
    {
      invoiceId: 'INV-T000001', customer: idMap['Alice Test'],
      amount: 1000, taxRate: 18, tax: 180, total: 1180, status: 'Sent',
      issueDate: new Date('2025-01-01'), dueDate: new Date('2025-02-01'),
    },
    {
      invoiceId: 'INV-T000002', customer: idMap['Alice Test'],
      amount: 500, taxRate: 5, tax: 25, total: 525, status: 'Paid',
      issueDate: new Date('2025-02-01'), dueDate: new Date('2025-03-01'),
    },
    {
      invoiceId: 'INV-T000003', customer: idMap['Alice Test'],
      amount: 2000, taxRate: 28, tax: 560, total: 2560, status: 'Overdue',
      issueDate: new Date('2025-03-01'), dueDate: new Date('2025-04-01'),
    },
    {
      invoiceId: 'INV-T000004', customer: idMap['Bob Test'],
      amount: 750, taxRate: 0, tax: 0, total: 750, status: 'Unpaid',
      issueDate: new Date('2025-04-01'), dueDate: new Date('2025-05-01'),
    },
    {
      invoiceId: 'INV-T000005', customer: idMap['Bob Test'],
      amount: 300, taxRate: 3, tax: 9, total: 309, status: 'Void',
      issueDate: new Date('2025-05-01'), dueDate: new Date('2025-06-01'),
    },
    {
      invoiceId: 'INV-T000006', customer: idMap['Carol Test'],
      amount: 100, taxRate: 18, tax: 18, total: 118, status: 'Draft',
      issueDate: new Date('2025-06-01'), dueDate: new Date('2025-07-01'),
    },
  ];
}

async function seedFixture() {
  await Invoice.deleteMany({});
  await Customer.deleteMany({});

  const customers = await Customer.insertMany(FIXTURE_CUSTOMERS);
  const idMap = Object.fromEntries(customers.map((c) => [c.name, c._id]));
  // insertMany bypasses hooks — store fixture values verbatim (same rationale as seed script)
  await Invoice.insertMany(makeInvoices(idMap));

  return { customers, idMap };
}

module.exports = { dbConnect, dbDisconnect, seedFixture, FIXTURE_CUSTOMERS };
