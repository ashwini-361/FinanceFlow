import { useQuery } from '@tanstack/react-query';
import { fetchSummary } from '../api';

export default function Summary() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['summary'],
    queryFn: fetchSummary,
  });

  if (isLoading) return <div className="p-8 text-text-secondary">Loading…</div>;
  if (isError)   return <div className="p-8 text-error">Failed to load summary.</div>;

  return (
    <div className="p-8">
      <h1 className="text-2xl font-semibold">Analytics Overview</h1>
      <p className="mt-1 text-sm text-text-secondary">Track key performance indicators and revenue metrics.</p>

      {data && (
        <div className="mt-6 grid grid-cols-4 gap-4">
          {[
            { label: 'Total Billed',   value: `$${(data.totals.totalBilled / 1_000_000).toFixed(1)}M` },
            { label: 'Total Tax',      value: `$${(data.totals.totalTax    / 1_000).toFixed(0)}k`    },
            { label: 'Invoices',       value: data.totals.invoiceCount.toLocaleString()               },
            { label: 'Customers',      value: data.totals.customerCount                               },
          ].map(({ label, value }) => (
            <div key={label} className="rounded-lg bg-white p-5 shadow-sm">
              <p className="text-xs text-text-secondary uppercase tracking-wide">{label}</p>
              <p className="mt-1 font-data text-2xl font-semibold text-text-primary">{value}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
