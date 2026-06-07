import api from './axios';

/**
 * @param {Object} params - page, limit, sortBy, sortOrder, status, customer,
 *   issueDateFrom, issueDateTo, dueDateFrom, dueDateTo, search
 */
export function fetchInvoices(params = {}) {
  return api.get('/invoices', { params }).then((r) => r.data);
}

/** @param {string} id */
export function fetchInvoice(id) {
  return api.get(`/invoices/${id}`).then((r) => r.data.data);
}

/**
 * @param {Object} body - customer, amount, taxRate, issueDate, dueDate, status
 * Server computes tax/total/invoiceId — never send those fields.
 */
export function createInvoice(body) {
  return api.post('/invoices', body).then((r) => r.data.data);
}

/**
 * @param {string} id
 * @param {Object} body - any subset of editable fields
 */
export function updateInvoice(id, body) {
  return api.patch(`/invoices/${id}`, body).then((r) => r.data.data);
}

/** @param {string} id */
export function deleteInvoice(id) {
  return api.delete(`/invoices/${id}`);
}
