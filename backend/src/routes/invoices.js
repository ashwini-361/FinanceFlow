'use strict';
const express = require('express');
const { getInvoices, getInvoice, postInvoice, patchInvoice, removeInvoice } = require('../controllers/invoiceController');

const router = express.Router();

router.get('/',     getInvoices);
router.get('/:id',  getInvoice);
router.post('/',    postInvoice);
router.patch('/:id', patchInvoice);
router.delete('/:id', removeInvoice);

module.exports = router;
