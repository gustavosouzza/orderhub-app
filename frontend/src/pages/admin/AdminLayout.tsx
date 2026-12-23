import { NavLink, Outlet } from 'react-router'

const tabClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-4 py-2 text-sm font-semibold transition ${isActive ? 'bg-orange-400 text-stone-950' : 'text-stone-400 hover:text-stone-50'}`

export function AdminLayout() {
  return (
    <div>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-orange-400">Painel admin</p>
          <h1 className="title-display mt-1 text-4xl sm:text-5xl">Gestão da loja</h1>
        </div>
        <nav className="flex gap-1 rounded-xl bg-stone-900 p-1 ring-1 ring-stone-800" aria-label="Seções do painel">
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
