import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext'
import { useCart } from '../cart/CartContext'
import { formatPrice } from '../lib/format'

const navClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-2 text-sm font-medium transition ${isActive ? 'bg-orange-500/10 text-orange-300' : 'text-stone-400 hover:bg-stone-800 hover:text-stone-50'}`

const ICONS = {
  menu: 'M4 6h16M4 12h16M4 18h10',
  orders: 'M7 3h10v18l-2.5-1.5L12 21l-2.5-1.5L7 21V3Zm3 5h4m-4 4h4',
  admin: 'M4 13h6V4H4v9Zm10 7h6v-9h-6v9ZM4 20h6v-3H4v3Zm10-13h6V4h-6v3Z',
  cart: 'M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6.2M10 21h.01M17 21h.01',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 9a7 7 0 0 1 14 0',
}

function Icon({ path, className = 'size-5' }: { path: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={path} />
    </svg>
  )
}

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2.5">
      <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 shadow-sm shadow-orange-500/20">
        <img src="/favicon.svg" alt="" className="size-9" />
      </span>
      <span className="font-display text-2xl uppercase tracking-wide">
        Order<span className="text-orange-400">Hub</span>
      </span>
    </Link>
  )
}

export function Layout() {
  const { user, isAdmin, logout } = useAuth()
  const { count, total } = useCart()
  const navigate = useNavigate()
  const location = useLocation()
  const onCatalog = location.pathname === '/'

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-stone-800 bg-stone-950/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
          <Logo />
          <nav className="ml-6 hidden items-center gap-1 md:flex">
            <NavLink to="/" end className={navClass}>
              Cardápio
            </NavLink>
            {user && (
              <NavLink to="/orders" className={navClass}>
                Meus pedidos
              </NavLink>
            )}
            {isAdmin && (
              <NavLink to="/admin" className={navClass}>
                Painel admin
              </NavLink>
            )}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Link
              to="/cart"
              className="relative flex items-center gap-2 rounded-xl px-2.5 py-2 text-stone-300 transition hover:bg-stone-800"
              aria-label={`Carrinho com ${count} itens`}
            >
              <Icon path={ICONS.cart} className="size-6" />
              {count > 0 && (
                <>
                  <span className="absolute left-6 top-0.5 flex size-5 items-center justify-center rounded-full bg-orange-400 text-[11px] font-bold text-stone-950 ring-2 ring-stone-950">
                    {count}
                  </span>
                  <span className="hidden text-sm font-semibold sm:inline">{formatPrice(total)}</span>
                </>
              )}
            </Link>
            {user ? (
              <div className="flex items-center gap-2">
                <span className="hidden items-center gap-2 rounded-xl bg-stone-800 py-1.5 pl-1.5 pr-3 text-sm lg:flex">
                  <span className="flex size-7 items-center justify-center rounded-lg bg-stone-900 text-xs font-bold text-orange-300 ring-1 ring-stone-800">
                    {user.name.charAt(0).toUpperCase()}
                  </span>
                  <span className="font-medium text-stone-100">{user.name.split(' ')[0]}</span>
                  {isAdmin && <span className="rounded-md bg-orange-500/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-orange-300">Admin</span>}
                </span>
                <button
                  onClick={() => {
                    logout()
                    navigate('/')
                  }}
                  className="rounded-xl px-3 py-2 text-sm font-medium text-stone-400 transition hover:bg-stone-800 hover:text-stone-50"
                >
                  Sair
                </button>
              </div>
            ) : (
              <Link to="/login" className="rounded-xl bg-stone-50 px-4 py-2 text-sm font-semibold text-stone-950 transition hover:bg-white">
                Entrar
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-8 sm:px-6 md:pb-16 md:pt-10">
        <Outlet />
      </main>

      <footer className="hidden border-t border-stone-800 md:block">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6 text-xs text-stone-400">
          <span>OrderHub · delivery de demonstração</span>
          <span>Pagamentos em modo de teste. Nenhum valor é cobrado.</span>
        </div>
      </footer>

      {/* Celular: barra do carrinho no cardápio e navegação inferior */}
      <div className="fixed inset-x-0 bottom-0 z-30 md:hidden">
        {onCatalog && count > 0 && (
          <div className="px-4 pb-2">
            <Link
              to="/cart"
              className="flex items-center justify-between rounded-2xl bg-orange-400 px-4 py-3.5 text-stone-950 shadow-lg shadow-orange-500/20"
            >
              <span className="flex items-center gap-2 text-sm font-semibold">
                <span className="flex size-6 items-center justify-center rounded-lg bg-stone-950/15 text-xs">{count}</span>
                Ver carrinho
              </span>
              <span className="text-sm font-bold">{formatPrice(total)}</span>
            </Link>
          </div>
        )}
        <nav className="grid grid-cols-4 border-t border-stone-800 bg-stone-950/85 pb-[env(safe-area-inset-bottom)] backdrop-blur" aria-label="Navegação principal">
          {[
            { to: '/', label: 'Cardápio', icon: ICONS.menu, end: true },
            { to: '/orders', label: 'Pedidos', icon: ICONS.orders },
            { to: '/cart', label: 'Carrinho', icon: ICONS.cart },
            isAdmin ? { to: '/admin', label: 'Admin', icon: ICONS.admin } : { to: user ? '/orders' : '/login', label: user ? 'Conta' : 'Entrar', icon: ICONS.user },
          ].map((item) => (
            <NavLink
              key={item.label}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium ${isActive && item.label !== 'Conta' ? 'text-orange-400' : 'text-stone-400'}`
              }
            >
              <Icon path={item.icon} />
              {item.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  )
}
