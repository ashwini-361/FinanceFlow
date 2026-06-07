'use strict';
const Customer = require('../models/customer');
const Invoice  = require('../models/invoice');

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

// Per TRD §12: totalBilled/totalTax cover ALL invoices.
// Change the $match filter here if the definition ever needs to exclude Draft/Void.
const ALL_INVOICES_FILTER = {};

async function getSummary() {
  const [totalsResult, topCustomersResult, customerCount] = await Promise.all([
    // Σ total and Σ tax over all invoices, plus invoice count
    Invoice.aggregate([
      { $match: ALL_INVOICES_FILTER },
      {
        $group: {
          _id:          null,
          totalBilled:  { $sum: '$total' },
          totalTax:     { $sum: '$tax' },
          invoiceCount: { $sum: 1 },
        },
      },
    ]),

    // Top 5 customers by totalBilled — $lookup to get name + company
    Invoice.aggregate([
      { $match: ALL_INVOICES_FILTER },
      {
        $group: {
          _id:          '$customer',
          totalBilled:  { $sum: '$total' },
          invoiceCount: { $sum: 1 },
        },
      },
      { $sort: { totalBilled: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from:         'customers',
          localField:   '_id',
          foreignField: '_id',
          as:           'customerDoc',
        },
      },
      { $unwind: '$customerDoc' },
      {
        $project: {
          _id:          0,
          customerId:   '$_id',
          name:         '$customerDoc.name',
          company:      '$customerDoc.company',
          totalBilled:  1,
          invoiceCount: 1,
        },
      },
    ]),

    Customer.countDocuments(),
  ]);

  const totals = totalsResult[0] ?? { totalBilled: 0, totalTax: 0, invoiceCount: 0 };

  return {
    totals: {
      totalBilled:   round2(totals.totalBilled),
      totalTax:      round2(totals.totalTax),
      invoiceCount:  totals.invoiceCount,
      customerCount,
    },
    topCustomers: topCustomersResult.map((c) => ({
      ...c,
      totalBilled: round2(c.totalBilled),
    })),
  };
}

module.exports = { getSummary };
