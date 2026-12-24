import { NavLink, Outlet } from 'react-router'

const tabClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-xl px-4 py-2 text-sm font-semibold transition ${isActive ? 'bg-ink text-white' : 'text-muted hover:text-ink'}`

export function AdminLayout() {
  return (
    <div>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-brand">Painel admin</p>
          <h1 className="title-display mt-1 text-3xl sm:text-4xl">Gestão da loja</h1>
        </div>
        <nav className="flex gap-1 rounded-xl bg-surface p-1 ring-1 ring-line" aria-label="Seções do painel">
          <NavLink to="/admin/orders" className={tabClass}>
            Pedidos
          </NavLink>
          <NavLink to="/admin/products" className={tabClass}>
            Cardápio
          </NavLink>
          <NavLink to="/admin/reviews" className={tabClass}>
            Avaliações
          </NavLink>
        </nav>
      </div>
      <Outlet />
    </div>
  )
}
