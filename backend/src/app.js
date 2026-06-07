'use strict';
const express = require('express');
const cors    = require('cors');
const { notFound, errorHandler } = require('./middleware/errorHandler');

// Ensure models are registered with Mongoose
require('./models/customer');
require('./models/invoice');

const app = express();

app.use(cors());
app.use(express.json());

const invoiceRoutes  = require('./routes/invoices');
const customerRoutes = require('./routes/customers');
const summaryRoutes  = require('./routes/summary');

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/invoices',  invoiceRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/summary',   summaryRoutes);

// 404 + central error handler
app.use(notFound);
app.use(errorHandler);

module.exports = app;
