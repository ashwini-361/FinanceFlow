// Mirrors backend enums — shared by table filters, form, and status chips
export const STATUSES = ['Sent', 'Unpaid', 'Overdue', 'Paid', 'Void', 'Draft'];

export const TAX_RATES = [0, 3, 5, 18, 28];

// Tailwind classes for each status chip
export const STATUS_STYLES = {
  Sent:    { bg: 'bg-blue-100',   text: 'text-blue-800'   },
  Unpaid:  { bg: 'bg-yellow-100', text: 'text-yellow-800' },
  Overdue: { bg: 'bg-red-100',    text: 'text-red-800'    },
  Paid:    { bg: 'bg-green-100',  text: 'text-green-800'  },
  Void:    { bg: 'bg-gray-100',   text: 'text-gray-500'   },
  Draft:   { bg: 'bg-gray-100',   text: 'text-gray-600'   },
};

export const OUTSTANDING_STATUSES = ['Sent', 'Unpaid', 'Overdue'];
