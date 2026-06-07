import api from './axios';

/** @param {Object} [params] - limit, search, etc. */
export function fetchCustomers(params = {}) {
  return api.get('/customers', { params }).then((r) => r.data.data);
}

/** @param {string} id */
export function fetchCustomer(id) {
  return api.get(`/customers/${id}`).then((r) => r.data);
}

/**
 * @param {string} id
 * @param {Object} params - same query params as fetchInvoices, customer is forced server-side
 */
export function fetchCustomerInvoices(id, params = {}) {
  return api.get(`/customers/${id}/invoices`, { params }).then((r) => r.data);
}
