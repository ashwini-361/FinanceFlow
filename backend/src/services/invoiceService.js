'use strict';
const mongoose = require('mongoose');
const Invoice  = require('../models/invoice');
const Customer = require('../models/customer');

const ALLOWED_SORT   = new Set(['amount', 'dueDate', 'total', 'issueDate']);
const ALLOWED_STATUS = new Set(['Sent', 'Unpaid', 'Overdue', 'Paid', 'Void', 'Draft']);

async function listInvoices({
  page, limit, sortBy, sortOrder,
  status, customer,
  issueDateFrom, issueDateTo,
  dueDateFrom,   dueDateTo,
  search,
}) {
  const filter = {};

  // Status (single or comma-separated, already validated by controller)
  if (status) {
    const parts = status.split(',').map((s) => s.trim());
    filter.status = parts.length === 1 ? parts[0] : { $in: parts };
  }

  // Customer ObjectId
  if (customer && mongoose.Types.ObjectId.isValid(customer)) {
    filter.customer = new mongoose.Types.ObjectId(customer);
  }

  // Issue date range (inclusive)
  if (issueDateFrom || issueDateTo) {
    filter.issueDate = {};
    if (issueDateFrom) filter.issueDate.$gte = new Date(issueDateFrom);
    if (issueDateTo)   filter.issueDate.$lte = new Date(issueDateTo);
  }

  // Due date range (inclusive)
  if (dueDateFrom || dueDateTo) {
    filter.dueDate = {};
    if (dueDateFrom) filter.dueDate.$gte = new Date(dueDateFrom);
    if (dueDateTo)   filter.dueDate.$lte = new Date(dueDateTo);
  }

  // Search: resolve matching customer _ids first (max 61 docs), then $or
  if (search) {
    const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const matchingCustomers = await Customer.find({ name: regex }, '_id').lean();
    const customerIds = matchingCustomers.map((c) => c._id);
    filter.$or = [
      { invoiceId: { $regex: regex } },
      { customer:  { $in: customerIds } },
    ];
  }

  const sortField = ALLOWED_SORT.has(sortBy) ? sortBy : 'issueDate';
  const sort  = { [sortField]: sortOrder === 'asc' ? 1 : -1 };
  const skip  = (page - 1) * limit;

  // Count + fetch in parallel; all filtering/sorting/pagination stays in MongoDB
  const [total, data] = await Promise.all([
    Invoice.countDocuments(filter),
    Invoice.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .populate('customer', 'name company')
      .lean(),
  ]);

  return {
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 0,
    },
  };
}

// ── Single invoice ────────────────────────────────────────────────────────────

async function getInvoiceById(id) {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  return Invoice.findById(id).populate('customer', 'name company').lean();
}

// ── invoiceId generator (INV-#######, retry on collision) ─────────────────────

async function generateInvoiceId() {
  for (let attempt = 0; attempt < 10; attempt++) {
    const digits = String(Math.floor(Math.random() * 9_000_000) + 1_000_000);
    const invoiceId = `INV-${digits}`;
    if (!(await Invoice.exists({ invoiceId }))) return invoiceId;
  }
  throw Object.assign(new Error('Could not generate a unique invoiceId'), { status: 500 });
}

// ── Create ────────────────────────────────────────────────────────────────────

async function createInvoice(data) {
  // Verify customer exists
  const customerExists = await Customer.exists({ _id: data.customer });
  if (!customerExists) {
    throw Object.assign(new Error('Customer not found'), { status: 400 });
  }

  const invoiceId = await generateInvoiceId();

  // Ignore any client-sent tax / total / invoiceId — hook recomputes them
  const doc = new Invoice({
    invoiceId,
    customer:  data.customer,
    amount:    data.amount,
    taxRate:   data.taxRate,
    issueDate: new Date(data.issueDate),
    dueDate:   new Date(data.dueDate),
    status:    data.status,
  });

  await doc.save(); // pre('validate') hooks fire here
  return Invoice.findById(doc._id).populate('customer', 'name company').lean();
}

// ── Update ────────────────────────────────────────────────────────────────────

async function updateInvoice(id, data) {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;

  const doc = await Invoice.findById(id);
  if (!doc) return null;

  // Verify new customer exists if being changed
  if (data.customer !== undefined) {
    const customerExists = await Customer.exists({ _id: data.customer });
    if (!customerExists) {
      throw Object.assign(new Error('Customer not found'), { status: 400 });
    }
    doc.customer = data.customer;
  }

  const dateFields = new Set(['issueDate', 'dueDate']);
  for (const field of ['amount', 'taxRate', 'issueDate', 'dueDate', 'status']) {
    if (data[field] !== undefined) {
      doc[field] = dateFields.has(field) ? new Date(data[field]) : data[field];
    }
  }

  await doc.save(); // pre('validate') hooks recompute tax/total and check dueDate
  return Invoice.findById(doc._id).populate('customer', 'name company').lean();
}

// ── Delete (stretch — prefer PATCH status=Void in the UI) ────────────────────

async function deleteInvoice(id) {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  const doc = await Invoice.findByIdAndDelete(id).lean();
  return doc; // null if not found
}

module.exports = { listInvoices, getInvoiceById, createInvoice, updateInvoice, deleteInvoice, ALLOWED_SORT, ALLOWED_STATUS };
