'use strict';
const express = require('express');
const { getCustomers, getCustomer, getCustomerInvoices } = require('../controllers/customerController');

const router = express.Router();

router.get('/',                 getCustomers);
router.get('/:id',              getCustomer);
router.get('/:id/invoices',     getCustomerInvoices);

module.exports = router;
