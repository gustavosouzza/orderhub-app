import { useState } from 'react'
import { Link } from 'react-router'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'
import { usePageTitle } from '../lib/usePageTitle'
import { formatDateTime, formatPrice, isOrderActive } from '../lib/format'
import type { OrderSummary, Page } from '../lib/types'
import { Icon } from '../components/Icon'
import { ButtonLink, EmptyState, ErrorState, ListSkeleton, PageHeader, Pagination, StatusBadge } from '../components/ui'

export function OrdersPage() {
  usePageTitle('Meus pedidos')
  const [page, setPage] = useState(0)
  const orders = useQuery({
    queryKey: ['orders', 'me', page],
    queryFn: () => api<Page<OrderSummary>>(`/orders/me?page=${page}&size=10`, { auth: true }),
    placeholderData: keepPreviousData,
    refetchInterval: (query) => (query.state.data?.content.some((order) => isOrderActive(order.status)) ? 30_000 : false),
  })

  return (
    <div>
      <PageHeader title="Meus pedidos" description="Acompanhe o status de cada pedido, do pagamento à entrega." />
      {orders.isPending ? (
        <ListSkeleton label="Carregando os pedidos" />
      ) : !orders.data ? (
        <ErrorState message={orders.error?.message ?? 'Não foi possível carregar os pedidos.'} onRetry={() => orders.refetch()} />
      ) : orders.data.content.length === 0 ? (
        <EmptyState
          icon="receipt"
          title="Você ainda não fez pedidos"
          description="Quando fizer, eles aparecem aqui."
          action={
            <ButtonLink to="/">Ver o cardápio</ButtonLink>
          }
        />
      ) : (
        <>
          <ul className="divide-y divide-line card overflow-hidden">
            {orders.data.content.map((order) => (
              <li key={order.id}>
                <Link to={`/orders/${order.id}`} className="flex items-center gap-4 p-4 transition hover:bg-sunken sm:p-5">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                    <Icon name="receipt" />
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-6">
                    <div className="sm:w-44">
                      <p className="font-semibold text-ink">Pedido #{order.id}</p>
                      <p className="text-sm text-muted">{formatDateTime(order.createdAt)}</p>
                    </div>
                    <StatusBadge status={order.status} />
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-semibold">{formatPrice(order.total)}</p>
                    <p className="text-sm text-muted">
                      {order.itemCount} {order.itemCount === 1 ? 'item' : 'itens'}
                    </p>
                  </div>
                  <Icon name="arrowRight" className="hidden size-4 text-muted sm:block" />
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
