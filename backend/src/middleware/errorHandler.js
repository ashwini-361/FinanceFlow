'use strict';

// 404 handler — place before the error handler in app.js
function notFound(req, res, next) {
  res.status(404).json({ error: { message: `Not found: ${req.method} ${req.originalUrl}` } });
}

// Central error middleware
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const status = err.status || err.statusCode || 500;

  // Mongoose validation errors and our domain rule errors → 400
  const isValidation =
    err.name === 'ValidationError' ||
    err.message === 'dueDate must be on or after issueDate';

  const code = isValidation ? 400 : status;

  const body = { error: { message: err.message || 'Internal server error' } };
  if (err.details) body.error.details = err.details;

  // Never leak stack traces
  res.status(code).json(body);
}

module.exports = { notFound, errorHandler };
