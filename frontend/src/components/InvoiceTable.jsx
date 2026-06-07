import { Link } from 'react-router-dom';
import StatusChip from './StatusChip';

const fmt = (n) =>
  Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const fmtDate = (d) =>
  new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

function SortIcon({ active, order }) {
  if (!active)
    return <span className="material-symbol text-[13px] text-outline-variant">unfold_more</span>;
  return (
    <span className="material-symbol text-[13px] text-surface-raised">
      {order === 'asc' ? 'arrow_upward' : 'arrow_downward'}
    </span>
  );
}

function Th({ children, sortField, currentSort, currentOrder, onSort, align = 'left' }) {
  const sortable = Boolean(sortField);
  const active = currentSort === sortField;
  return (
    <th
      onClick={sortable ? () => onSort(sortField) : undefined}
      className={`px-4 py-3 text-xs font-semibold text-text-secondary uppercase tracking-wider
        ${align === 'right' ? 'text-right' : 'text-left'}
        ${sortable ? 'cursor-pointer select-none hover:text-text-primary' : ''}`}
    >
      <span className={`inline-flex items-center gap-1 ${align === 'right' ? 'justify-end' : ''}`}>
        {children}
        {sortable && <SortIcon active={active} order={currentOrder} />}
      </span>
    </th>
  );
}

/**
 * Reusable invoice table — renders rows only.
 * Toolbar (search/filter/date) and pagination live in the parent page.
 * Pass onEdit to enable per-row edit buttons.
 */
export default function InvoiceTable({
  invoices = [],
  isLoading = false,
  sortBy = '',
  sortOrder = 'asc',
  onSort,
  onEdit,
}) {
  return (
    <div className={`rounded-xl border border-outline-variant bg-white overflow-hidden transition-opacity ${isLoading ? 'opacity-50' : ''}`}>
      <table className="min-w-full">
        <thead>
          <tr className="border-b border-outline-variant bg-surface-container-low">
            <Th>Invoice ID</Th>
            <Th>Customer</Th>
            <Th sortField="amount" currentSort={sortBy} currentOrder={sortOrder} onSort={onSort} align="right">
              Amount
            </Th>
            <Th align="right">Tax %</Th>
            <Th align="right">Total</Th>
            <Th sortField="dueDate" currentSort={sortBy} currentOrder={sortOrder} onSort={onSort}>
              Due Date
            </Th>
            <Th>Status</Th>
            {onEdit && <th className="w-10" />}
          </tr>
        </thead>
        <tbody className="divide-y divide-outline-variant">
          {invoices.length === 0 && !isLoading ? (
            <tr>
              <td colSpan={7} className="px-4 py-12 text-center text-sm text-text-secondary">
                No invoices found.
              </td>
            </tr>
          ) : (
            invoices.map((inv) => (
              <tr key={inv._id} className="hover:bg-surface-container-low transition-colors">
                <td className="px-4 py-3 text-sm font-mono text-text-secondary">{inv.invoiceId}</td>
                <td className="px-4 py-3 text-sm">
                  <Link
                    to={`/customers/${inv.customer._id}`}
                    className="font-medium text-text-primary hover:underline"
                  >
                    {inv.customer.name}
                  </Link>
                </td>
                <td className="px-4 py-3 text-right text-sm font-mono text-text-primary">
                  ₹{fmt(inv.amount)}
                </td>
                <td className="px-4 py-3 text-right text-sm font-mono text-text-secondary">
                  {inv.taxRate}%
                </td>
                <td className="px-4 py-3 text-right text-sm font-mono font-semibold text-text-primary">
                  ₹{fmt(inv.total)}
                </td>
                <td className="px-4 py-3 text-sm font-mono text-text-secondary">
                  {fmtDate(inv.dueDate)}
                </td>
                <td className="px-4 py-3">
                  <StatusChip status={inv.status} />
                </td>
                {onEdit && (
                  <td className="pr-3 text-right">
                    <button
                      onClick={() => onEdit(inv)}
                      aria-label={`Edit ${inv.invoiceId}`}
                      className="rounded-lg p-1.5 text-text-secondary hover:bg-surface-container hover:text-text-primary transition-colors"
                    >
                      <span className="material-symbol text-[16px]">edit</span>
                    </button>
                  </td>
                )}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
