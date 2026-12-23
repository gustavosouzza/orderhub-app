import { NavLink, Outlet } from 'react-router'

const tabClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-4 py-2 text-sm font-semibold transition ${isActive ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500 hover:text-zinc-900'}`

export function AdminLayout() {
  return (
    <div>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-orange-600">Painel admin</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Gestão da loja</h1>
        </div>
        <nav className="flex gap-1 rounded-xl bg-zinc-200/60 p-1" aria-label="Seções do painel">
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
