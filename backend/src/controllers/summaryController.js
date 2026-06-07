'use strict';
const { getSummary } = require('../services/summaryService');

async function summary(req, res, next) {
  try {
    const data = await getSummary();
    res.json(data);
  } catch (err) {
    next(err);
  }
}

module.exports = { summary };
