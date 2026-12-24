import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import { usePageTitle } from '../lib/usePageTitle'
import { formatDateTime, formatPrice, isOrderActive } from '../lib/format'
import type { CheckoutResponse, Order } from '../lib/types'
import { useAuth } from '../auth/AuthContext'
import { OrderTimeline } from '../components/OrderTimeline'
import { OrderProgress } from '../components/OrderProgress'
import { Icon } from '../components/Icon'
import { FoodArt } from '../components/FoodArt'
import { OrderReviewCard } from '../components/OrderReviewCard'
import { ConfirmDialog } from '../components/Modal'
import { useToast } from '../components/Toast'
import { Button, ErrorState, OrderDetailSkeleton, StatusBadge } from '../components/ui'

export function OrderDetailPage() {
  const { id } = useParams()
  usePageTitle(`Pedido #${id}`)
  const { user } = useAuth()
  const queryClient = useQueryClient()
  // O carrinho manda para cá quando o pedido foi criado, mas o checkout não abriu.
  const checkoutError = (useLocation().state as { checkoutError?: string } | null)?.checkoutError
  const [actionError, setActionError] = useState<string | null>(checkoutError ?? null)
  const { notify } = useToast()

  const [confirmingCancel, setConfirmingCancel] = useState(false)

  const order = useQuery({
    queryKey: ['order', id],
    queryFn: () => api<Order>(`/orders/${id}`, { auth: true }),
    // O status muda na loja e no pagamento: a página acompanha até o pedido terminar.
    refetchInterval: (query) => (query.state.data && isOrderActive(query.state.data.status) ? 10_000 : false),
  })

  const cancel = useMutation({
    onMutate: async () => {
      setActionError(null)
      // Uma consulta em andamento traria o status antigo por cima do cancelamento.
      await queryClient.cancelQueries({ queryKey: ['order', id] })
    },
    mutationFn: () => api<Order>(`/orders/${id}/cancel`, { method: 'POST', auth: true }),
    onSuccess: (data) => {
      queryClient.setQueryData(['order', id], data)
      queryClient.invalidateQueries({ queryKey: ['orders'] })
      queryClient.invalidateQueries({ queryKey: ['products'] })
      notify('Pedido cancelado. Os itens voltaram ao estoque.', 'info')
    },
    onError: (error) => setActionError(error.message),
    onSettled: () => setConfirmingCancel(false),
  })

  const pay = useMutation({
    onMutate: () => setActionError(null),
    mutationFn: () => api<CheckoutResponse>(`/orders/${id}/checkout`, { method: 'POST', auth: true }),
    onSuccess: (session) => window.location.assign(session.checkoutUrl),
    onError: (error) => setActionError(error.message),
  })

  if (order.isPending) return <OrderDetailSkeleton />
  if (!order.data) return <ErrorState message={order.error?.message ?? 'Não foi possível abrir o pedido.'} onRetry={() => order.refetch()} />

  const data = order.data
  const pending = data.status === 'PENDING_PAYMENT'
  const isOwner = data.customer.id === user?.id

  return (
    <div>
      <Link to={isOwner ? '/orders' : '/admin/orders'} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink">
        <Icon name="arrowLeft" className="size-4" strokeWidth={2} />
        Voltar
      </Link>
      <div className="mt-1 mb-6 flex flex-wrap items-center gap-4">
        <h1 className="title-display text-3xl sm:text-4xl">Pedido #{data.id}</h1>
        <StatusBadge status={data.status} />
        <p className="text-sm text-muted">Criado em {formatDateTime(data.createdAt)}</p>
      </div>

      <div className="mb-8">
        <OrderProgress status={data.status} history={data.history} />
      </div>

      {pending && isOwner && (
        <div className="mb-8 flex flex-wrap items-center gap-4 rounded-card bg-warning-soft p-5 ring-1 ring-mustard">
          <div className="basis-full sm:flex-1 sm:basis-auto">
            <p className="font-semibold text-warning">Aguardando pagamento</p>
            <p className="text-sm text-warning">
              O estoque fica reservado até {formatDateTime(data.expiresAt)}. Depois disso o pedido expira.
            </p>
          </div>
          <Button variant="danger" onClick={() => setConfirmingCancel(true)}>
            Cancelar pedido
          </Button>
          <Button onClick={() => pay.mutate()} loading={pay.isPending}>
            Pagar agora
          </Button>
        </div>
      )}
      {pending && confirmingCancel && (
        <ConfirmDialog
          title={`Cancelar o pedido #${data.id}?`}
          confirmLabel="Sim, cancelar"
          loading={cancel.isPending}
          onConfirm={() => cancel.mutate()}
          onClose={() => setConfirmingCancel(false)}
        >
          Os itens deixam de ficar reservados. Para pedir de novo, será preciso montar outro carrinho.
        </ConfirmDialog>
      )}
      {data.status === 'DELIVERED' && (
        <div className="mb-8">
          <OrderReviewCard orderId={data.id} isOwner={isOwner} />
        </div>
      )}
      {pending && actionError && (
        <div className="mb-6">
          <ErrorState message={actionError} />
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <section className="h-fit card overflow-hidden">
          <h2 className="border-b border-line px-6 py-4 font-semibold">Itens</h2>
          <table className="w-full text-sm">
            <thead className="bg-sunken/60 text-left text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-4 py-3 font-medium sm:px-6">Produto</th>
                <th className="hidden px-6 py-3 font-medium sm:table-cell">Preço</th>
                <th className="hidden px-6 py-3 font-medium sm:table-cell">Qtd.</th>
                <th className="px-4 py-3 text-right font-medium sm:px-6">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.items.map((item) => (
                <tr key={item.productId}>
                  <td className="px-4 py-3 font-medium text-ink sm:px-6">
                    <span className="flex items-center gap-3">
                      <FoodArt name={item.productName} category="" imageUrl={item.imageUrl} className="size-11 shrink-0 rounded-xl" />
                      <span>
                        {item.productName}
                        <span className="block text-xs font-normal text-muted sm:hidden">
                          {item.quantity} × {formatPrice(item.unitPrice)}
                        </span>
                      </span>
                    </span>
                  </td>
                  <td className="hidden px-6 py-3 text-muted sm:table-cell">{formatPrice(item.unitPrice)}</td>
                  <td className="hidden px-6 py-3 text-muted sm:table-cell">{item.quantity}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-medium sm:px-6">{formatPrice(item.subtotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="flex justify-between border-t border-line px-4 py-4 text-base font-bold sm:px-6">
            <span>Total</span>
            <span>{formatPrice(data.total)}</span>
          </p>
        </section>
        <aside className="h-fit card p-6">
          <h2 className="mb-5 font-semibold">Histórico</h2>
          <OrderTimeline history={data.history} viewerEmail={isOwner ? data.customer.email : undefined} />
        </aside>
      </div>
    </div>
  )
}
