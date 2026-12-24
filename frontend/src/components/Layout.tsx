import { Suspense } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext'
import { useCart } from '../cart/CartContext'
import { formatPrice } from '../lib/format'
import { Icon, type IconName } from './Icon'
import { ErrorBoundary } from './ErrorBoundary'
import { ScrollToTop } from './ScrollToTop'
import { ButtonLink, LoadingState } from './ui'

const navClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-control px-3 py-2 text-sm font-semibold transition ${isActive ? 'bg-brand-soft text-brand-strong' : 'text-muted hover:bg-sunken hover:text-ink'}`

export function Logo() {
  return (
    <Link to="/" className="flex min-h-11 items-center gap-2.5">
      <img src="/favicon.svg" alt="" className="size-9" />
      <span className="font-display text-2xl font-semibold tracking-tight">
        Order<span className="text-brand">Hub</span>
      </span>
    </Link>
  )
}

function CartIcon({ count, className }: { count: number; className?: string }) {
  return (
    <span className="relative">
      <Icon name="cart" className={className} />
      {count > 0 && (
        <span className="absolute -right-3.5 -top-2.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-[11px] font-bold text-white ring-2 ring-canvas">
          {count}
        </span>
      )}
    </span>
  )
}

export function Layout() {
  const { user, isAdmin, logout } = useAuth()
  const { count, total } = useCart()
  const navigate = useNavigate()
  const location = useLocation()
  const onCatalog = location.pathname === '/'

  const tabs: { to: string; label: string; icon: IconName; end?: boolean }[] = [
    { to: '/', label: 'Cardápio', icon: 'menu', end: true },
    { to: '/orders', label: 'Pedidos', icon: 'receipt' },
    { to: '/cart', label: 'Carrinho', icon: 'cart' },
  ]
  if (isAdmin) tabs.push({ to: '/admin', label: 'Admin', icon: 'dashboard' })
  else if (!user) tabs.push({ to: '/login', label: 'Entrar', icon: 'user' })

  return (
    <div className="flex min-h-screen flex-col">
      <ScrollToTop />
      <header className="sticky top-0 z-30 border-b border-line bg-canvas/90 backdrop-blur-md">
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
              className="flex min-h-11 items-center gap-4 rounded-control px-3 transition hover:bg-sunken"
              aria-label={`Carrinho com ${count} ${count === 1 ? 'item' : 'itens'}`}
            >
              <CartIcon count={count} className="size-6" />
              {count > 0 && <span className="hidden text-sm font-semibold sm:inline">{formatPrice(total)}</span>}
            </Link>
            {user ? (
              <>
                <span className="hidden items-center gap-2 text-sm lg:flex">
                  <span className="flex size-8 items-center justify-center rounded-full bg-mustard text-sm font-bold">{user.name.charAt(0).toUpperCase()}</span>
                  <span className="font-semibold">{user.name.split(' ')[0]}</span>
                </span>
                <button
                  onClick={() => {
                    logout()
                    navigate('/')
                  }}
                  className="min-h-11 rounded-control px-3 text-sm font-semibold text-muted transition hover:bg-sunken hover:text-ink"
                >
                  Sair
                </button>
              </>
            ) : (
              <ButtonLink to="/login">Entrar</ButtonLink>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-5 sm:px-6 md:pb-16 md:pt-10">
        <ErrorBoundary resetKey={location.pathname}>
          <Suspense fallback={<LoadingState />}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>

      <footer className="hidden border-t border-line md:block">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6 text-xs text-muted">
          <span>OrderHub · delivery de demonstração</span>
          <span>Pagamentos em modo de teste. Nenhum valor é cobrado.</span>
        </div>
      </footer>

      {/* Celular: barra do carrinho no cardápio e navegação inferior */}
      <div className="fixed inset-x-0 bottom-0 z-30 md:hidden">
        {onCatalog && count > 0 && (
          <div className="px-4 pb-2">
            <Link to="/cart" className="flex items-center justify-between rounded-control bg-brand px-4 py-3.5 text-white shadow-lg shadow-brand/25">
              <span className="flex items-center gap-2 text-sm font-semibold">
                <span className="flex h-6 min-w-6 items-center justify-center rounded-lg bg-white/20 px-1 text-xs">{count}</span>
                Ver carrinho
              </span>
              <span className="text-sm font-bold">{formatPrice(total)}</span>
            </Link>
          </div>
        )}
        <nav className="flex border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]" aria-label="Navegação principal">
          {tabs.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) => `flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold ${isActive ? 'text-brand' : 'text-muted'}`}
            >
              {tab.icon === 'cart' ? <CartIcon count={count} /> : <Icon name={tab.icon} />}
              {tab.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  )
}
