import { NavLink } from 'react-router-dom';

const NAV = [
  { to: '/',            label: 'Invoices',   icon: 'receipt_long' },
  { to: '/customers',   label: 'Customers',  icon: 'people'       },
  { to: '/summary',     label: 'Analytics',  icon: 'bar_chart'    },
];

export default function Layout({ children }) {
  return (
    <div className="flex h-screen overflow-hidden bg-surface-strong">
      {/* Sidebar */}
      <aside className="flex w-44 flex-shrink-0 flex-col bg-surface-base text-white">
        {/* Logo */}
        <div className="px-4 py-5">
          <div className="mb-0.5 flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded bg-surface-raised text-surface-base font-bold text-sm">
              FF
            </span>
            <span className="font-semibold text-sm leading-tight">FinanceFlow</span>
          </div>
          <p className="pl-10 text-xs text-gray-400">Enterprise Tier</p>
        </div>

        {/* New Invoice CTA */}
        <div className="px-3 pb-4">
          <NavLink
            to="/?new=1"
            className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-surface-raised px-3 py-2 text-sm font-semibold text-surface-base hover:opacity-90 transition-opacity"
          >
            <span className="material-symbol text-base">add</span>
            New Invoice
          </NavLink>
        </div>

        {/* Nav links */}
        <nav className="flex-1 space-y-0.5 px-2">
          {NAV.map(({ to, label, icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-surface-raised text-surface-base'
                    : 'text-gray-400 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <span className="material-symbol text-[18px]">{icon}</span>
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Settings */}
        <div className="border-t border-white/10 p-3">
          <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-gray-400 hover:bg-white/10 hover:text-white transition-colors">
            <span className="material-symbol text-[18px]">settings</span>
            Settings
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
