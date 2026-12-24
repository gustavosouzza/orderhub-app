import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../auth/AuthContext'
import { useCart } from '../cart/CartContext'
import { ApiError, api } from '../lib/api'
import { usePageTitle } from '../lib/usePageTitle'
import { formatPrice } from '../lib/format'
import type { CheckoutResponse, Order } from '../lib/types'
import { FoodArt } from '../components/FoodArt'
import { Icon } from '../components/Icon'
import { QuantityStepper } from '../components/QuantityStepper'
import { useToast } from '../components/Toast'
import { Button, ButtonLink, EmptyState, ErrorState, PageHeader } from '../components/ui'

export function CartPage() {
  usePageTitle('Seu pedido')
  const { items, total, setQuantity, remove, clear } = useCart()
  const { user } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const { notify } = useToast()

  if (items.length === 0) {
    return (
      <div>
        <PageHeader title="Seu pedido" />
        <EmptyState
          icon="bag"
          title="Seu carrinho está vazio"
          description="Escolha algo no cardápio para fechar o pedido."
          action={
            <ButtonLink to="/">Ver o cardápio</ButtonLink>
          }
        />
      </div>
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
      queryClient.invalidateQueries({ queryKey: ['products'] })
      try {
        const session = await api<CheckoutResponse>(`/orders/${order.id}/checkout`, { method: 'POST', auth: true })
        clear()
        window.location.assign(session.checkoutUrl)
      } catch {
        // O pedido já existe: tentar de novo pelo carrinho criaria outro. Quem retoma o pagamento é a página dele.
        clear()
        navigate(`/orders/${order.id}`, {
          state: { checkoutError: 'O pedido foi criado, mas não conseguimos abrir o pagamento. Tente de novo em “Pagar agora”.' },
        })
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Não foi possível fechar o pedido.')
      setSubmitting(false)
    }
  }

  return (
    <div>
      <PageHeader title="Seu pedido" description="Confira os itens antes de ir para o pagamento." />
      <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <ul className="divide-y divide-line card overflow-hidden">
          {items.map((item) => (
            <li key={item.productId} className="grid grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-3 p-4 sm:grid-cols-[auto_1fr_auto_6rem_auto]">
              <FoodArt name={item.name} category={item.category} imageUrl={item.imageUrl} className="size-20 shrink-0 rounded-xl" />
              <div className="min-w-0">
                <p className="font-semibold text-ink">{item.name}</p>
                <p className="text-sm text-muted">{formatPrice(item.price)} cada</p>
              </div>
              <button
                onClick={() => {
                  remove(item.productId)
                  notify(`${item.name} saiu do carrinho`, 'info')
                }}
                className="flex size-11 items-center justify-center self-start rounded-lg text-muted hover:bg-sunken hover:text-danger sm:order-last sm:size-9 sm:self-center"
                aria-label={`Remover ${item.name}`}
              >
                <Icon name="close" className="size-4" strokeWidth={2} />
              </button>
              {/* No celular, quantidade e subtotal formam a segunda linha; a partir de sm viram colunas. */}
              <div className="col-span-3 flex items-center justify-between sm:contents">
                <QuantityStepper name={item.name} value={item.quantity} max={item.stock} onChange={(quantity) => setQuantity(item.productId, quantity)} />
                <p className="text-right font-bold">{formatPrice(item.price * item.quantity)}</p>
              </div>
            </li>
          ))}
        </ul>

        <aside className="h-fit card p-6 lg:sticky lg:top-24">
          <h2 className="font-semibold text-ink">Resumo</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between text-muted">
              <dt>Itens</dt>
              <dd>{items.reduce((sum, item) => sum + item.quantity, 0)}</dd>
            </div>
            <div className="flex justify-between text-muted">
              <dt>Taxa de entrega</dt>
              <dd className="font-semibold text-success">Grátis</dd>
            </div>
            <div className="flex justify-between border-t border-line pt-3 text-base font-bold text-ink">
              <dt>Total</dt>
              <dd>{formatPrice(total)}</dd>
            </div>
          </dl>
          {error && (
            <div className="mt-4">
              <ErrorState message={error} />
            </div>
          )}
          <Button className="mt-6 min-h-12 w-full" onClick={checkout} loading={submitting}>
            {user ? 'Fechar pedido e pagar' : 'Entrar para fechar o pedido'}
          </Button>
          <div className="mt-4 flex items-start gap-2 rounded-xl bg-sunken/60 p-3 text-xs text-muted">
            <Icon name="shield" className="mt-0.5 size-4 shrink-0 text-success" strokeWidth={2} />
            <span>Você será levado ao checkout de pagamento. Modo de teste: nenhum valor é cobrado.</span>
          </div>
        </aside>
      </div>
    </div>
  )
}
