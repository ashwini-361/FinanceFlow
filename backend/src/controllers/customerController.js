'use strict';
const mongoose = require('mongoose');
const { listCustomers, getCustomerProfile, listCustomerInvoices } = require('../services/customerService');
const { ALLOWED_SORT, ALLOWED_STATUS } = require('../services/invoiceService');

// ── GET /api/customers ────────────────────────────────────────────────────────

async function getCustomers(req, res, next) {
  try {
    const data = await listCustomers(req.query.search);
    res.json({ data });
  } catch (err) {
    next(err);
  }
}

// ── GET /api/customers/:id ────────────────────────────────────────────────────

async function getCustomer(req, res, next) {
  try {
    const profile = await getCustomerProfile(req.params.id);
    if (!profile) return res.status(404).json({ error: { message: 'Customer not found' } });
    res.json(profile);
  } catch (err) {
    next(err);
  }
}

// ── GET /api/customers/:id/invoices ───────────────────────────────────────────

async function getCustomerInvoices(req, res, next) {
  try {
    // 404 for invalid ObjectId or customer that doesn't exist — consistent with GET /:id
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: { message: 'Customer not found' } });
    }
    const exists = await require('../models/customer').exists({ _id: req.params.id });
    if (!exists) {
      return res.status(404).json({ error: { message: 'Customer not found' } });
    }

    const page      = Math.max(1, parseInt(req.query.page,  10) || 1);
    const limit     = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const sortBy    = ALLOWED_SORT.has(req.query.sortBy) ? req.query.sortBy : 'issueDate';
    const sortOrder = req.query.sortOrder === 'asc' ? 'asc' : 'desc';

    let status;
    if (req.query.status) {
      const parts = req.query.status.split(',').map((s) => s.trim());
      const bad   = parts.filter((s) => !ALLOWED_STATUS.has(s));
      if (bad.length) {
        return res.status(400).json({
          error: { message: `Invalid status value(s): ${bad.join(', ')}` },
        });
      }
      status = parts.join(',');
    }

    const result = await listCustomerInvoices(req.params.id, {
      page, limit, sortBy, sortOrder,
      status,
      issueDateFrom: req.query.issueDateFrom,
      issueDateTo:   req.query.issueDateTo,
      dueDateFrom:   req.query.dueDateFrom,
      dueDateTo:     req.query.dueDateTo,
      search:        req.query.search,
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
}

module.exports = { getCustomers, getCustomer, getCustomerInvoices };
