'use strict';
const { listInvoices, getInvoiceById, createInvoice, updateInvoice, deleteInvoice, ALLOWED_SORT, ALLOWED_STATUS } = require('../services/invoiceService');
const { createInvoiceSchema, updateInvoiceSchema, parseBody } = require('../utils/validate');

// ── GET /api/invoices ─────────────────────────────────────────────────────────

async function getInvoices(req, res, next) {
  try {
    const page  = Math.max(1, parseInt(req.query.page,  10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));

    const sortBy    = ALLOWED_SORT.has(req.query.sortBy) ? req.query.sortBy : 'issueDate';
    const sortOrder = req.query.sortOrder === 'asc' ? 'asc' : 'desc';

    let status;
    if (req.query.status) {
      const parts = req.query.status.split(',').map((s) => s.trim());
      const bad   = parts.filter((s) => !ALLOWED_STATUS.has(s));
      if (bad.length) {
        return res.status(400).json({
          error: { message: `Invalid status value(s): ${bad.join(', ')}. Allowed: ${[...ALLOWED_STATUS].join(', ')}` },
        });
      }
      status = parts.join(',');
    }

    const result = await listInvoices({
      page, limit, sortBy, sortOrder,
      status,
      customer:      req.query.customer,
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

// ── GET /api/invoices/:id ─────────────────────────────────────────────────────

async function getInvoice(req, res, next) {
  try {
    const invoice = await getInvoiceById(req.params.id);
    if (!invoice) return res.status(404).json({ error: { message: 'Invoice not found' } });
    res.json({ data: invoice });
  } catch (err) {
    next(err);
  }
}

// ── POST /api/invoices ────────────────────────────────────────────────────────

async function postInvoice(req, res, next) {
  try {
    const data    = parseBody(createInvoiceSchema, req.body);
    const invoice = await createInvoice(data);
    res.status(201).json({ data: invoice });
  } catch (err) {
    next(err);
  }
}

// ── PATCH /api/invoices/:id ───────────────────────────────────────────────────

async function patchInvoice(req, res, next) {
  try {
    const data    = parseBody(updateInvoiceSchema, req.body);
    const invoice = await updateInvoice(req.params.id, data);
    if (invoice === null) return res.status(404).json({ error: { message: 'Invoice not found' } });
    res.json({ data: invoice });
  } catch (err) {
    next(err);
  }
}

// ── DELETE /api/invoices/:id (stretch — void via PATCH preferred) ─────────────

async function removeInvoice(req, res, next) {
  try {
    const invoice = await deleteInvoice(req.params.id);
    if (!invoice) return res.status(404).json({ error: { message: 'Invoice not found' } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

module.exports = { getInvoices, getInvoice, postInvoice, patchInvoice, removeInvoice };
