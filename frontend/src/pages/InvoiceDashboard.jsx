import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { fetchInvoices } from '../api';
import { STATUSES } from '../constants';
import { useDebounce } from '../hooks/useDebounce';
import InvoiceTable from '../components/InvoiceTable';
import InvoiceModal from '../components/InvoiceModal';

const PAGE_SIZE = 20;

function Pagination({ page, totalPages, total, limit, onPage }) {
  if (!total) return null;
  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);

  // Build at most 5 page buttons centred on current page
  const pages = [];
  let start = Math.max(1, page - 2);
  let end = Math.min(totalPages, start + 4);
  start = Math.max(1, end - 4);
  for (let p = start; p <= end; p++) pages.push(p);

  return (
    <div className="flex items-center justify-between py-4">
      <p className="text-sm text-text-secondary">
        Showing{' '}
        <span className="font-medium text-text-primary">{from.toLocaleString()}–{to.toLocaleString()}</span>
        {' '}of{' '}
        <span className="font-medium text-text-primary">{total.toLocaleString()}</span>
      </p>
      <div className="flex items-center gap-1">
        <NavBtn
          icon="chevron_left"
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
          label="Previous page"
        />
        {pages.map((p) => (
          <button
            key={p}
            onClick={() => onPage(p)}
            className={`flex h-8 w-8 items-center justify-center rounded-lg text-sm transition-colors ${
              p === page
                ? 'bg-surface-base text-white font-semibold'
                : 'text-text-secondary hover:bg-surface-container'
            }`}
          >
            {p}
          </button>
        ))}
        <NavBtn
          icon="chevron_right"
          disabled={page >= totalPages}
          onClick={() => onPage(page + 1)}
          label="Next page"
        />
      </div>
    </div>
  );
}

function NavBtn({ icon, disabled, onClick, label }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="flex h-8 w-8 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-container disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
    >
      <span className="material-symbol text-[18px]">{icon}</span>
    </button>
  );
}

function DateRange({ label, from, to, onFrom, onTo }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-xs text-text-secondary whitespace-nowrap">{label}</span>
      <input
        type="date"
        value={from}
        onChange={onFrom}
        className="h-9 rounded-lg border border-outline-variant px-2 text-sm text-text-primary focus:border-primary focus:outline-none"
      />
      <span className="text-text-secondary text-xs">–</span>
      <input
        type="date"
        value={to}
        onChange={onTo}
        className="h-9 rounded-lg border border-outline-variant px-2 text-sm text-text-primary focus:border-primary focus:outline-none"
      />
    </div>
  );
}

export default function InvoiceDashboard() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [issueDateFrom, setIssueDateFrom] = useState('');
  const [issueDateTo, setIssueDateTo] = useState('');
  const [dueDateFrom, setDueDateFrom] = useState('');
  const [dueDateTo, setDueDateTo] = useState('');
  const [sortBy, setSortBy] = useState('');
  const [sortOrder, setSortOrder] = useState('asc');
  const [page, setPage] = useState(1);
  // modal: null | { mode: 'create' } | { mode: 'edit', invoice: {...} }
  const [modal, setModal] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();

  // Open create modal when sidebar "New Invoice" navigates to /?new=1
  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setModal({ mode: 'create' });
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const debouncedSearch = useDebounce(search, 300);

  const params = {
    page,
    limit: PAGE_SIZE,
    ...(debouncedSearch && { search: debouncedSearch }),
    ...(status && { status }),
    ...(issueDateFrom && { issueDateFrom }),
    ...(issueDateTo && { issueDateTo }),
    ...(dueDateFrom && { dueDateFrom }),
    ...(dueDateTo && { dueDateTo }),
    ...(sortBy && { sortBy, sortOrder }),
  };

  const { data: result, isLoading, isError } = useQuery({
    queryKey: ['invoices', params],
    queryFn: () => fetchInvoices(params),
    placeholderData: keepPreviousData,
  });

  function handleSort(field) {
    if (sortBy === field) {
      setSortOrder((o) => (o === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
    setPage(1);
  }

  function makeFilterHandler(setter) {
    return (e) => { setter(e.target.value); setPage(1); };
  }

  const hasFilters = search || status || issueDateFrom || issueDateTo || dueDateFrom || dueDateTo;

  function clearFilters() {
    setSearch('');
    setStatus('');
    setIssueDateFrom('');
    setIssueDateTo('');
    setDueDateFrom('');
    setDueDateTo('');
    setPage(1);
  }

  const invoices = result?.data ?? [];
  const pagination = result?.pagination;

  return (
    <div className="flex flex-col h-full">
      {/* Page header */}
      <div className="border-b border-outline-variant px-8 py-6 bg-white">
        <h1 className="text-2xl font-semibold text-text-primary">Invoices</h1>
        <p className="mt-0.5 text-sm text-text-secondary">Manage and track your accounts receivable.</p>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3 border-b border-outline-variant bg-white px-8 py-3">
        {/* Search */}
        <div className="relative">
          <span className="material-symbol pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-text-secondary">
            search
          </span>
          <input
            type="text"
            placeholder="Search ID or customer…"
            value={search}
            onChange={makeFilterHandler(setSearch)}
            className="h-9 w-56 rounded-lg border border-outline-variant pl-9 pr-3 text-sm text-text-primary placeholder:text-text-secondary focus:border-primary focus:outline-none"
          />
        </div>

        {/* Status filter */}
        <select
          value={status}
          onChange={makeFilterHandler(setStatus)}
          className="h-9 rounded-lg border border-outline-variant px-3 text-sm text-text-primary focus:border-primary focus:outline-none"
        >
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>

        <DateRange
          label="Issue:"
          from={issueDateFrom}
          to={issueDateTo}
          onFrom={makeFilterHandler(setIssueDateFrom)}
          onTo={makeFilterHandler(setIssueDateTo)}
        />

        <DateRange
          label="Due:"
          from={dueDateFrom}
          to={dueDateTo}
          onFrom={makeFilterHandler(setDueDateFrom)}
          onTo={makeFilterHandler(setDueDateTo)}
        />

        {hasFilters && (
          <button
            onClick={clearFilters}
            className="h-9 rounded-lg px-3 text-sm text-text-secondary hover:text-text-primary hover:bg-surface-container transition-colors"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto px-8 py-5">
        {isError && (
          <p className="mb-4 text-sm text-error">Failed to load invoices. Check the API server.</p>
        )}

        <InvoiceTable
          invoices={invoices}
          isLoading={isLoading}
          sortBy={sortBy}
          sortOrder={sortOrder}
          onSort={handleSort}
          onEdit={(inv) => setModal({ mode: 'edit', invoice: inv })}
        />

        {pagination && (
          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            total={pagination.total}
            limit={pagination.limit}
            onPage={setPage}
          />
        )}
      </div>

      {/* Create / Edit modal */}
      {modal && (
        <InvoiceModal
          mode={modal.mode}
          invoice={modal.invoice ?? null}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  );
}
