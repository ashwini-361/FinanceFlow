import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchCustomers } from '../api/customers';
import { createInvoice, updateInvoice } from '../api/invoices';
import { STATUSES, TAX_RATES } from '../constants';

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

const toDateInput = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

const EMPTY = {
  customerId: '',
  company: '',
  amount: '',
  taxRate: 18,
  issueDate: '',
  dueDate: '',
  status: 'Draft',
};

function Field({ label, children, error }) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-text-primary">{label}</label>
      {children}
      {error && <p className="mt-1 text-xs text-error">{error}</p>}
    </div>
  );
}

const inputCls =
  'w-full rounded-lg border border-outline-variant px-3 py-2 text-sm text-text-primary focus:border-primary focus:outline-none disabled:bg-surface-container disabled:text-text-secondary';

export default function InvoiceModal({ mode = 'create', invoice = null, onClose }) {
  const qc = useQueryClient();

  // --- customers list ---
  const { data: customers = [] } = useQuery({
    queryKey: ['customers', 'all'],
    queryFn: () => fetchCustomers({ limit: 100 }),
    staleTime: 5 * 60_000,
  });

  // --- form state ---
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});

  // Pre-fill on edit mode
  useEffect(() => {
    if (mode === 'edit' && invoice) {
      setForm({
        customerId: invoice.customer._id,
        company: invoice.customer.company,
        amount: String(invoice.amount),
        taxRate: invoice.taxRate,
        issueDate: toDateInput(invoice.issueDate),
        dueDate: toDateInput(invoice.dueDate),
        status: invoice.status,
      });
    }
  }, [mode, invoice]);

  // Auto-fill company when customer changes
  function handleCustomerChange(e) {
    const id = e.target.value;
    const cust = customers.find((c) => c._id === id);
    setForm((f) => ({ ...f, customerId: id, company: cust?.company ?? '' }));
    setErrors((e) => ({ ...e, customerId: undefined }));
  }

  function set(key) {
    return (e) => {
      const val = e.target.type === 'number' ? e.target.value : e.target.value;
      setForm((f) => ({ ...f, [key]: key === 'taxRate' ? Number(e.target.value) : e.target.value }));
      setErrors((er) => ({ ...er, [key]: undefined }));
    };
  }

  // Live tax/total preview
  const amt = parseFloat(form.amount) || 0;
  const previewTax = round2(amt * form.taxRate / 100);
  const previewTotal = round2(amt + previewTax);

  // --- validation ---
  function validate() {
    const errs = {};
    if (!form.customerId) errs.customerId = 'Customer is required.';
    const a = parseFloat(form.amount);
    if (form.amount === '' || isNaN(a)) errs.amount = 'Amount is required.';
    else if (a < 0) errs.amount = 'Amount must be ≥ 0.';
    if (!form.issueDate) errs.issueDate = 'Issue date is required.';
    if (!form.dueDate) errs.dueDate = 'Due date is required.';
    if (form.issueDate && form.dueDate && form.dueDate < form.issueDate)
      errs.dueDate = 'Due date must be on or after issue date.';
    return errs;
  }

  // --- mutations ---
  const onSuccess = () => {
    qc.invalidateQueries({ queryKey: ['invoices'] });
    qc.invalidateQueries({ queryKey: ['summary'] });
    onClose();
  };

  const createMut = useMutation({
    mutationFn: createInvoice,
    onSuccess,
  });

  const updateMut = useMutation({
    mutationFn: ({ id, body }) => updateInvoice(id, body),
    onSuccess,
  });

  const isPending = createMut.isPending || updateMut.isPending;
  const apiError = createMut.error?.response?.data?.error?.message
    ?? updateMut.error?.response?.data?.error?.message;

  function handleSubmit(e) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    const body = {
      customer: form.customerId,
      amount: parseFloat(form.amount),
      taxRate: form.taxRate,
      issueDate: form.issueDate,
      dueDate: form.dueDate,
      status: form.status,
    };

    if (mode === 'edit') {
      updateMut.mutate({ id: invoice._id, body });
    } else {
      createMut.mutate(body);
    }
  }

  return (
    /* Backdrop */
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div role="dialog" aria-modal="true" aria-label={mode === 'edit' ? 'Edit invoice' : 'New invoice'} className="w-full max-w-lg rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-outline-variant px-6 py-4">
          <h2 className="text-lg font-semibold text-text-primary">
            {mode === 'edit' ? 'Edit invoice' : 'New invoice'}
          </h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-container transition-colors"
          >
            <span className="material-symbol text-[20px]">close</span>
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} noValidate>
          <div className="space-y-4 px-6 py-5">
            {/* Customer */}
            <Field label="Customer" error={errors.customerId}>
              <select
                value={form.customerId}
                onChange={handleCustomerChange}
                className={inputCls}
              >
                <option value="">Select customer</option>
                {customers.map((c) => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))}
              </select>
            </Field>

            {/* Company (read-only) */}
            <Field label="Company (auto-filled)">
              <input
                type="text"
                value={form.company}
                readOnly
                disabled
                placeholder="Will auto-fill"
                className={inputCls}
              />
            </Field>

            {/* Amount + Tax Rate */}
            <div className="grid grid-cols-2 gap-4">
              <Field label="Amount" error={errors.amount}>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-text-secondary">
                    ₹
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    value={form.amount}
                    onChange={set('amount')}
                    className={`${inputCls} pl-6`}
                  />
                </div>
              </Field>

              <Field label="Tax rate">
                <select value={form.taxRate} onChange={set('taxRate')} className={inputCls}>
                  {TAX_RATES.map((r) => (
                    <option key={r} value={r}>{r}%</option>
                  ))}
                </select>
              </Field>
            </div>

            {/* Issue Date + Due Date */}
            <div className="grid grid-cols-2 gap-4">
              <Field label="Issue date" error={errors.issueDate}>
                <input
                  type="date"
                  value={form.issueDate}
                  onChange={set('issueDate')}
                  className={inputCls}
                />
              </Field>

              <Field label="Due date" error={errors.dueDate}>
                <input
                  type="date"
                  value={form.dueDate}
                  onChange={set('dueDate')}
                  className={inputCls}
                />
              </Field>
            </div>

            {/* Status */}
            <Field label="Status">
              <select value={form.status} onChange={set('status')} className={inputCls}>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </Field>

            {/* Tax · Total preview */}
            <div className="flex items-center gap-3 rounded-xl bg-surface-container px-4 py-3">
              <span className="text-sm text-text-secondary">Tax</span>
              <span className="rounded-lg bg-white px-3 py-1 font-mono text-sm font-medium text-text-primary">
                ₹{previewTax.toFixed(2)}
              </span>
              <span className="text-text-secondary">·</span>
              <span className="text-sm text-text-secondary">Total</span>
              <span className="rounded-lg bg-white px-3 py-1 font-mono text-sm font-semibold text-text-primary">
                ₹{previewTotal.toFixed(2)}
              </span>
              <span className="ml-auto text-xs italic text-text-secondary">(computed)</span>
            </div>

            {/* API error */}
            {apiError && (
              <p className="rounded-lg bg-red-50 px-4 py-2 text-sm text-error">{apiError}</p>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 border-t border-outline-variant px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-outline-variant px-5 py-2 text-sm font-medium text-text-primary hover:bg-surface-container transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="rounded-xl bg-surface-raised px-5 py-2 text-sm font-semibold text-surface-base hover:opacity-90 disabled:opacity-50 transition-opacity"
            >
              {isPending ? 'Saving…' : 'Save invoice'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
