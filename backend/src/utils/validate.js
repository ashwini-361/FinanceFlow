'use strict';
const { z } = require('zod');
const mongoose = require('mongoose');
const { TAX_RATES, STATUSES } = require('../models/invoice');

const objectId = z.string().refine(
  (v) => mongoose.Types.ObjectId.isValid(v),
  { message: 'Must be a valid ObjectId' }
);

const isoDate = z.string().regex(
  /^\d{4}-\d{2}-\d{2}$/,
  { message: 'Must be a date in YYYY-MM-DD format' }
);

const createInvoiceSchema = z.object({
  customer:  objectId,
  amount:    z.number({ required_error: 'amount is required' }).min(0, 'amount must be >= 0'),
  taxRate:   z.number({ required_error: 'taxRate is required' })
               .refine((v) => TAX_RATES.includes(v), { message: `taxRate must be one of ${TAX_RATES.join(', ')}` }),
  issueDate: isoDate,
  dueDate:   isoDate,
  status:    z.enum(STATUSES).optional().default('Draft'),
});

const updateInvoiceSchema = z.object({
  customer:  objectId.optional(),
  amount:    z.number().min(0, 'amount must be >= 0').optional(),
  taxRate:   z.number()
               .refine((v) => TAX_RATES.includes(v), { message: `taxRate must be one of ${TAX_RATES.join(', ')}` })
               .optional(),
  issueDate: isoDate.optional(),
  dueDate:   isoDate.optional(),
  status:    z.enum(STATUSES).optional(),
});

// Parse + strip unknown keys; throw structured 400 error on failure
function parseBody(schema, body) {
  const result = schema.safeParse(body);
  if (!result.success) {
    const details = result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`);
    const err = new Error(details.join('; '));
    err.status = 400;
    err.details = details;
    throw err;
  }
  return result.data;
}

module.exports = { createInvoiceSchema, updateInvoiceSchema, parseBody };
