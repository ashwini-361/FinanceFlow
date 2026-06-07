'use strict';
const mongoose = require('mongoose');
const Customer = require('../models/customer');
const Invoice  = require('../models/invoice');
const { STATUSES } = require('../models/invoice');
const { listInvoices } = require('./invoiceService');

const OUTSTANDING_STATUSES = ['Sent', 'Unpaid', 'Overdue'];

// ── GET /api/customers ────────────────────────────────────────────────────────

async function listCustomers(search) {
  const filter = {};
  if (search) {
    const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.name = { $regex: regex };
  }
  return Customer.find(filter, '_id name company').sort({ name: 1 }).lean();
}

// ── GET /api/customers/:id ────────────────────────────────────────────────────

async function getCustomerProfile(id) {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;

  const customer = await Customer.findById(id, '_id name company').lean();
  if (!customer) return null;

  const customerId = new mongoose.Types.ObjectId(id);

  // Single aggregation: totals + statusBreakdown via $facet
  const [result] = await Invoice.aggregate([
    { $match: { customer: customerId } },
    {
      $facet: {
        totals: [
          {
            $group: {
              _id: null,
              totalBilled:  { $sum: '$total' },
              totalTax:     { $sum: '$tax' },
              invoiceCount: { $sum: 1 },
              outstanding:  {
                $sum: {
                  $cond: [{ $in: ['$status', OUTSTANDING_STATUSES] }, '$total', 0],
                },
              },
            },
          },
        ],
        byStatus: [
          { $group: { _id: '$status', count: { $sum: 1 } } },
        ],
      },
    },
  ]);

  const totals = result.totals[0] ?? {
    totalBilled: 0, totalTax: 0, invoiceCount: 0, outstanding: 0,
  };

  // Build statusBreakdown with all 6 statuses present (zero-fill missing ones)
  const statusBreakdown = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  for (const { _id, count } of result.byStatus) statusBreakdown[_id] = count;

  const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

  return {
    customer,
    metrics: {
      totalBilled:     round2(totals.totalBilled),
      totalTax:        round2(totals.totalTax),
      outstanding:     round2(totals.outstanding),
      invoiceCount:    totals.invoiceCount,
      statusBreakdown,
    },
  };
}

// ── GET /api/customers/:id/invoices ───────────────────────────────────────────
// Reuses Phase 3 list machinery with a forced customer filter.

async function listCustomerInvoices(customerId, queryParams) {
  return listInvoices({ ...queryParams, customer: customerId });
}

module.exports = { listCustomers, getCustomerProfile, listCustomerInvoices };
