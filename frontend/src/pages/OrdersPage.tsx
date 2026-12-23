import { useState } from 'react'
import { Link } from 'react-router'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'
import { formatDateTime, formatPrice } from '../lib/format'
import type { OrderSummary, Page } from '../lib/types'
import { EmptyState, ErrorState, LoadingState, PageHeader, Pagination, StatusBadge } from '../components/ui'

export function OrdersPage() {
  const [page, setPage] = useState(0)
  const orders = useQuery({
    queryKey: ['orders', 'me', page],
    queryFn: () => api<Page<OrderSummary>>(`/orders/me?page=${page}&size=10`, { auth: true }),
    placeholderData: keepPreviousData,
  })

  return (
    <div>
      <PageHeader title="Meus pedidos" description="Acompanhe o status de cada pedido, do pagamento à entrega." />
      {orders.isPending ? (
        <LoadingState />
      ) : orders.isError ? (
        <ErrorState message={orders.error.message} onRetry={() => orders.refetch()} />
      ) : orders.data.content.length === 0 ? (
        <EmptyState
          icon="receipt"
          title="Você ainda não fez pedidos"
          description="Quando fizer, eles aparecem aqui."
          action={
            <Link to="/" className="font-semibold text-orange-400">
              Ir para a loja →
            </Link>
          }
        />
      ) : (
        <>
          <ul className="divide-y divide-stone-800 overflow-hidden rounded-3xl bg-stone-900 ring-1 ring-stone-800">
            {orders.data.content.map((order) => (
              <li key={order.id}>
                <Link to={`/orders/${order.id}`} className="flex flex-wrap items-center gap-4 p-5 transition hover:bg-stone-800/60">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-orange-500/10 text-orange-400">
                    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M7 3h10v18l-2.5-1.5L12 21l-2.5-1.5L7 21V3Zm3 5h4m-4 4h4" />
                    </svg>
                  </span>
                  <div className="min-w-32">
                    <p className="font-semibold text-stone-50">Pedido #{order.id}</p>
                    <p className="text-sm text-stone-400">{formatDateTime(order.createdAt)}</p>
                  </div>
                  <StatusBadge status={order.status} />
                  <p className="text-sm text-stone-400">
                    {order.itemCount} {order.itemCount === 1 ? 'item' : 'itens'}
                  </p>
                  <p className="ml-auto font-semibold">{formatPrice(order.total)}</p>
                  <span className="text-stone-500" aria-hidden="true">
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <Pagination page={page} totalPages={orders.data.totalPages} onChange={setPage} />
        </>
      )}
    </div>
  )
}
