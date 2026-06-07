import { STATUS_STYLES } from '../constants';

export default function StatusChip({ status }) {
  const { bg, text } = STATUS_STYLES[status] ?? { bg: 'bg-gray-100', text: 'text-gray-600' };
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${bg} ${text}`}>
      {status}
    </span>
  );
}
