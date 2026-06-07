'use strict';
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const path     = require('path');
const fs       = require('fs');

const Customer = require('../src/models/customer');
const Invoice  = require('../src/models/invoice');

const SEED_PATH = path.resolve(__dirname, '../../drive-download-20260607T094554Z-3-001/seed-data.json');

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB');

  // Step 1 — clear collections (idempotent)
  await Invoice.deleteMany({});
  await Customer.deleteMany({});
  console.log('Collections cleared');

  const records = JSON.parse(fs.readFileSync(SEED_PATH, 'utf8'));

  // Step 2 — derive 61 unique {customer, company} pairs and insert
  const pairMap = new Map(); // name -> company
  for (const r of records) {
    if (!pairMap.has(r.customer)) pairMap.set(r.customer, r.company);
  }

  const customerDocs = await Customer.insertMany(
    [...pairMap.entries()].map(([name, company]) => ({ name, company }))
  );

  // Build name -> ObjectId map
  const nameToId = new Map();
  for (const doc of customerDocs) nameToId.set(doc.name, doc._id);

  console.log(`Inserted ${customerDocs.length} customers`);

  // Step 3 — persist seed's original tax/total verbatim.
  // Use the raw MongoDB collection (bypasses ALL Mongoose middleware + schema casting).
  // Mongoose 9 runs pre('validate') even during insertMany, which recomputes tax/total
  // for 18 rows where seed values differ from round2 output. Going raw keeps the seed
  // as the canonical source of truth; the hook remains active for all API write paths.
  const invoiceDocs = records.map((r) => ({
    invoiceId: r.invoiceId,
    customer:  nameToId.get(r.customer),
    amount:    r.amount,
    taxRate:   r.taxRate,
    tax:       r.tax,    // verbatim from seed-data.json
    total:     r.total,  // verbatim from seed-data.json
    status:    r.status,
    issueDate: new Date(r.issueDate),
    dueDate:   new Date(r.dueDate),
  }));

  await mongoose.connection.db.collection('invoices').insertMany(invoiceDocs);

  const invoiceCount  = await Invoice.countDocuments();
  const customerCount = await Customer.countDocuments();
  console.log(`Inserted ${invoiceCount} invoices`);
  console.log(`Final counts — customers: ${customerCount}, invoices: ${invoiceCount}`);

  // Spot-check: first invoice populated
  const sample = await Invoice.findOne({ invoiceId: records[0].invoiceId })
    .populate('customer', 'name company');
  console.log('Spot-check invoice:', {
    invoiceId: sample.invoiceId,
    customer:  sample.customer.name,
    company:   sample.customer.company,
    tax:       sample.tax,
    total:     sample.total,
  });

  await mongoose.disconnect();
  console.log('Done.');
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
