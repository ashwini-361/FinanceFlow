'use strict';
const mongoose = require('mongoose');

const TAX_RATES = [0, 3, 5, 18, 28];
const STATUSES  = ['Sent', 'Unpaid', 'Overdue', 'Paid', 'Void', 'Draft'];

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

const invoiceSchema = new mongoose.Schema(
  {
    invoiceId: { type: String, required: true, unique: true, trim: true },
    customer:  { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
    amount:    { type: Number, required: true, min: 0 },
    taxRate:   { type: Number, required: true, enum: TAX_RATES },
    tax:       { type: Number, min: 0 },
    total:     { type: Number, min: 0 },
    status:    { type: String, required: true, enum: STATUSES, default: 'Draft', index: true },
    issueDate: { type: Date, required: true, index: true },
    dueDate:   { type: Date, required: true, index: true },
  },
  { timestamps: true }
);

// Recompute tax/total from amount + taxRate on every write — never trust client values
invoiceSchema.pre('validate', async function () {
  if (this.amount != null && this.taxRate != null) {
    this.tax   = round2(this.amount * this.taxRate / 100);
    this.total = round2(this.amount + this.tax);
  }
});

// Reject dueDate before issueDate
invoiceSchema.pre('validate', async function () {
  if (this.issueDate && this.dueDate && this.dueDate < this.issueDate) {
    throw new Error('dueDate must be on or after issueDate');
  }
});

// Compound indexes for common filter+sort paths
invoiceSchema.index({ status: 1, dueDate: 1 });
invoiceSchema.index({ customer: 1, issueDate: -1 });

module.exports = mongoose.model('Invoice', invoiceSchema);
module.exports.TAX_RATES = TAX_RATES;
module.exports.STATUSES  = STATUSES;
module.exports.round2    = round2;
