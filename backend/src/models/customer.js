'use strict';
const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema(
  {
    name:    { type: String, required: true, unique: true, trim: true },
    company: { type: String, required: true, unique: true, trim: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Customer', customerSchema);
