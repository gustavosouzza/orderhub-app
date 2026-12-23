import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import { formatDateTime, formatPrice } from '../lib/format'
import type { CheckoutResponse, Order } from '../lib/types'
import { useAuth } from '../auth/AuthContext'
import { OrderTimeline } from '../components/OrderTimeline'
import { OrderProgress } from '../components/OrderProgress'
import { FoodArt } from '../components/FoodArt'
import { OrderReviewCard } from '../components/OrderReviewCard'
import { useToast } from '../components/Toast'
import { Button, ErrorState, LoadingState, StatusBadge } from '../components/ui'

export function OrderDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [actionError, setActionError] = useState<string | null>(null)
  const { notify } = useToast()

  const order = useQuery({ queryKey: ['order', id], queryFn: () => api<Order>(`/orders/${id}`, { auth: true }) })

  const cancel = useMutation({
    mutationFn: () => api<Order>(`/orders/${id}/cancel`, { method: 'POST', auth: true }),
    onSuccess: (data) => {
      queryClient.setQueryData(['order', id], data)
      queryClient.invalidateQueries({ queryKey: ['orders'] })
      queryClient.invalidateQueries({ queryKey: ['products'] })
      notify('Pedido cancelado. Os itens voltaram ao estoque.', 'info')
    },
    onError: (error) => setActionError(error.message),
  })

  const pay = useMutation({
    mutationFn: () => api<CheckoutResponse>(`/orders/${id}/checkout`, { method: 'POST', auth: true }),
    onSuccess: (session) => window.location.assign(session.checkoutUrl),
    onError: (error) => setActionError(error.message),
  })

  if (order.isPending) return <LoadingState />
  if (order.isError) return <ErrorState message={order.error.message} onRetry={() => order.refetch()} />

  const data = order.data
  const pending = data.status === 'PENDING_PAYMENT'
  const isOwner = data.customer.id === user?.id

  return (
    <div>
      <Link to={isOwner ? '/orders' : '/admin/orders'} className="text-sm font-medium text-stone-400 hover:text-stone-50">
        ← Voltar
      </Link>
      <div className="mt-4 mb-6 flex flex-wrap items-center gap-4">
        <h1 className="title-display text-4xl sm:text-5xl">Pedido #{data.id}</h1>
        <StatusBadge status={data.status} />
        <p className="text-sm text-stone-400">Criado em {formatDateTime(data.createdAt)}</p>
      </div>

      <div className="mb-8">
        <OrderProgress status={data.status} history={data.history} />
      </div>

      {pending && isOwner && (
        <div className="mb-8 flex flex-wrap items-center gap-4 rounded-3xl bg-amber-500/10 p-5 ring-1 ring-amber-500/30">
          <div className="flex-1">
            <p className="font-semibold text-amber-100">Aguardando pagamento</p>
            <p className="text-sm text-amber-200">
              O estoque fica reservado até {formatDateTime(data.expiresAt)}. Depois disso o pedido expira.
            </p>
          </div>
          <Button variant="danger" onClick={() => cancel.mutate()} loading={cancel.isPending}>
            Cancelar pedido
          </Button>
          <Button onClick={() => pay.mutate()} loading={pay.isPending}>
            Pagar agora
          </Button>
        </div>
      )}
      {data.status === 'DELIVERED' && (
        <div className="mb-8">
          <OrderReviewCard orderId={data.id} isOwner={isOwner} />
        </div>
      )}
      {actionError && (
        <div className="mb-6">
          <ErrorState message={actionError} />
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <section className="overflow-x-auto rounded-3xl bg-stone-900 ring-1 ring-stone-800">
          <h2 className="border-b border-stone-800 px-6 py-4 font-semibold">Itens</h2>
          <table className="w-full min-w-[520px] text-sm">
            <thead className="bg-stone-950/40 text-left text-xs uppercase tracking-wide text-stone-400">
              <tr>
                <th className="px-6 py-3 font-medium">Produto</th>
                <th className="px-6 py-3 font-medium">Preço</th>
                <th className="px-6 py-3 font-medium">Qtd.</th>
                <th className="px-6 py-3 text-right font-medium">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-800">
              {data.items.map((item) => (
                <tr key={item.productId}>
                  <td className="px-6 py-3 font-medium text-stone-50">
                    <span className="flex items-center gap-3">
                      <FoodArt name={item.productName} category="" imageUrl={item.imageUrl} className="size-11 shrink-0 rounded-xl" />
                      {item.productName}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-stone-400">{formatPrice(item.unitPrice)}</td>
                  <td className="px-6 py-3 text-stone-400">{item.quantity}</td>
                  <td className="px-6 py-3 text-right font-medium">{formatPrice(item.subtotal)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-stone-800">
                <td colSpan={3} className="px-6 py-4 font-semibold">
                  Total
                </td>
                <td className="px-6 py-4 text-right text-base font-bold">{formatPrice(data.total)}</td>
              </tr>
            </tfoot>
          </table>
        </section>
        <aside className="h-fit rounded-3xl bg-stone-900 p-6 ring-1 ring-stone-800">
          <h2 className="mb-5 font-semibold">Histórico</h2>
          <OrderTimeline history={data.history} />
        </aside>
      </div>
    </div>
  )
}
