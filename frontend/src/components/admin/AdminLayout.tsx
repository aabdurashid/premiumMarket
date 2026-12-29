import { NavLink, Outlet } from 'react-router-dom'
import { useI18n } from '../../hooks/useI18n'

const tabClass = ({ isActive }: { isActive: boolean }) =>
  `shrink-0 whitespace-nowrap border-b-2 px-1 pb-3 text-sm font-bold transition ${
    isActive ? 'border-brand-500 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-900'
  }`

/** Admin bo'limlari menyusi */
export default function AdminLayout() {
  const { t } = useI18n()
  return (
    <div className="space-y-6">
      <nav className="-mx-4 flex gap-6 overflow-x-auto border-b border-slate-200 px-4 sm:mx-0 sm:px-0" aria-label={t.nav.admin}>
        <NavLink to="/admin" end className={tabClass}>
          {t.panel.tabs.overview}
        </NavLink>
        <NavLink to="/admin/orders" className={tabClass}>
          {t.panel.tabs.orders}
        </NavLink>
        <NavLink to="/admin/products" className={tabClass}>
          {t.panel.tabs.products}
        </NavLink>
        <NavLink to="/admin/users" className={tabClass}>
          {t.panel.tabs.users}
        </NavLink>
      </nav>
      <Outlet />
    </div>
  )
}
