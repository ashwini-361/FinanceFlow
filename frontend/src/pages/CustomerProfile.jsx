import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { fetchCustomer } from '../api';

export default function CustomerProfile() {
  const { id } = useParams();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['customer', id],
    queryFn: () => fetchCustomer(id),
  });

  if (isLoading) return <div className="p-8 text-text-secondary">Loading…</div>;
  if (isError)   return <div className="p-8 text-error">Customer not found.</div>;

  return (
    <div className="p-8">
      <h1 className="text-2xl font-semibold">{data?.customer?.name}</h1>
      <p className="text-sm text-text-secondary">{data?.customer?.company}</p>
    </div>
  );
}
