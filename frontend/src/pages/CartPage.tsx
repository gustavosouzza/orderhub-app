import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../auth/AuthContext'
import { useCart } from '../cart/CartContext'
import { ApiError, api } from '../lib/api'
import { formatPrice } from '../lib/format'
import type { CheckoutResponse, Order } from '../lib/types'
import { FoodArt } from '../components/FoodArt'
import { useToast } from '../components/Toast'
import { Button, EmptyState, ErrorState, PageHeader } from '../components/ui'

export function CartPage() {
  const { items, total, setQuantity, remove, clear } = useCart()
  const { user } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const { notify } = useToast()

  if (items.length === 0) {
    return (
      <EmptyState
        icon="bag"
        title="Seu carrinho está vazio"
        description="Escolha algo no cardápio para fechar o pedido."
        action={
          <Link to="/" className="font-semibold text-orange-400 hover:text-orange-500">
            Ver o cardápio →
          </Link>
        }
      />
    )
  }

  const checkout = async () => {
    if (!user) {
      navigate('/login', { state: { from: '/cart' } })
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      const order = await api<Order>('/orders', {
        method: 'POST',
        auth: true,
        body: { items: items.map((item) => ({ productId: item.productId, quantity: item.quantity })) },
      })
      clear()
      queryClient.invalidateQueries({ queryKey: ['products'] })
      const session = await api<CheckoutResponse>(`/orders/${order.id}/checkout`, { method: 'POST', auth: true })
      window.location.assign(session.checkoutUrl)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Não foi possível fechar o pedido.')
      setSubmitting(false)
    }
  }

  return (
    <div>
      <PageHeader title="Seu pedido" description="Preço e estoque são conferidos de novo pelo servidor ao fechar o pedido." />
      <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <ul className="divide-y divide-stone-800 overflow-hidden rounded-3xl bg-stone-900 ring-1 ring-stone-800">
          {items.map((item) => (
            <li key={item.productId} className="flex flex-wrap items-center gap-4 p-4 sm:flex-nowrap">
              <FoodArt name={item.name} category={item.category} imageUrl={item.imageUrl} className="size-20 shrink-0 rounded-2xl" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-stone-50">{item.name}</p>
                <p className="text-sm text-stone-400">{formatPrice(item.price)} cada</p>
              </div>
              <div className="ml-auto flex items-center rounded-xl ring-1 ring-stone-800 sm:ml-0">
                <button
                  className="px-3 py-1.5 text-stone-400 hover:text-stone-50 disabled:text-stone-600"
                  onClick={() => setQuantity(item.productId, item.quantity - 1)}
                  disabled={item.quantity <= 1}
                  aria-label={`Diminuir ${item.name}`}
                >
                  −
                </button>
                <span className="w-8 text-center text-sm font-semibold" aria-label={`Quantidade de ${item.name}`}>
                  {item.quantity}
                </span>
                <button
                  className="px-3 py-1.5 text-stone-400 hover:text-stone-50 disabled:text-stone-600"
                  onClick={() => setQuantity(item.productId, item.quantity + 1)}
                  disabled={item.quantity >= item.stock}
                  aria-label={`Aumentar ${item.name}`}
                >
                  +
                </button>
              </div>
              <p className="w-24 text-right font-bold">{formatPrice(item.price * item.quantity)}</p>
              <button
                onClick={() => {
                  remove(item.productId)
                  notify(`${item.name} saiu do carrinho`, 'info')
                }}
                className="rounded-lg p-2 text-stone-500 hover:bg-stone-800 hover:text-rose-400"
                aria-label={`Remover ${item.name}`}
              >
                ✕
              </button>
            </li>
          ))}
        </ul>

        <aside className="h-fit rounded-3xl bg-stone-900 p-6 ring-1 ring-stone-800 lg:sticky lg:top-24">
          <h2 className="font-semibold text-stone-50">Resumo</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between text-stone-400">
              <dt>Itens</dt>
              <dd>{items.reduce((sum, item) => sum + item.quantity, 0)}</dd>
            </div>
            <div className="flex justify-between text-stone-400">
              <dt>Taxa de entrega</dt>
              <dd className="font-semibold text-emerald-400">Grátis</dd>
            </div>
            <div className="flex justify-between border-t border-stone-800 pt-3 text-base font-bold text-stone-50">
              <dt>Total</dt>
              <dd>{formatPrice(total)}</dd>
            </div>
          </dl>
          {error && (
            <div className="mt-4">
              <ErrorState message={error} />
            </div>
          )}
          <Button className="mt-6 w-full" onClick={checkout} loading={submitting}>
            {user ? 'Fechar pedido e pagar' : 'Entrar para fechar o pedido'}
          </Button>
          <div className="mt-4 flex items-start gap-2 rounded-xl bg-stone-950/40 p-3 text-xs text-stone-400">
            <svg viewBox="0 0 24 24" className="mt-0.5 size-4 shrink-0 text-emerald-400" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6l7-3Z" />
            </svg>
            <span>Você será levado ao checkout de pagamento. Modo de teste: nenhum valor é cobrado.</span>
          </div>
        </aside>
      </div>
    </div>
  )
}
