import { useState } from 'react'
import { Link } from 'react-router'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../lib/api'
import { usePageTitle } from '../../lib/usePageTitle'
import { STATUS_LABEL, formatDateTime, formatPrice } from '../../lib/format'
import type { DashboardSummary, Order, OrderStatus, OrderSummary, Page } from '../../lib/types'
import { useToast } from '../../components/Toast'
import { Button, EmptyState, ErrorState, ListSkeleton, Pagination, Skeleton, StatusBadge } from '../../components/ui'

const FILTERS: (OrderStatus | '')[] = ['', 'PENDING_PAYMENT', 'PAID', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'EXPIRED']

const NEXT: Partial<Record<OrderStatus, { status: OrderStatus; label: string }>> = {
  PAID: { status: 'SHIPPED', label: 'Saiu para entrega' },
  SHIPPED: { status: 'DELIVERED', label: 'Marcar como entregue' },
}

export function AdminOrdersPage() {
  usePageTitle('Pedidos da loja')
  const [status, setStatus] = useState<OrderStatus | ''>('')
  const [page, setPage] = useState(0)
  const queryClient = useQueryClient()
  const { notify } = useToast()
  const summary = useQuery({
    queryKey: ['admin-summary'],
    queryFn: () => api<DashboardSummary>('/admin/orders/summary', { auth: true }),
  })

  const orders = useQuery({
    queryKey: ['admin-orders', status, page],
    queryFn: () => api<Page<OrderSummary>>(`/admin/orders?page=${page}&size=10${status ? `&status=${status}` : ''}`, { auth: true }),
    placeholderData: keepPreviousData,
  })

  const advance = useMutation({
    mutationFn: ({ id, next }: { id: number; next: OrderStatus }) =>
      api<Order>(`/admin/orders/${id}/status`, { method: 'PATCH', auth: true, body: { status: next } }),
    onSuccess: (order) => {
      queryClient.invalidateQueries({ queryKey: ['admin-orders'] })
      queryClient.invalidateQueries({ queryKey: ['admin-summary'] })
      notify(`Pedido #${order.id}: ${STATUS_LABEL[order.status].toLowerCase()}`)
    },
  })

  const nextAction = (order: OrderSummary, className: string) => {
    const next = NEXT[order.status]
    if (!next) return null
    return (
      <Button
        variant={next.status === 'SHIPPED' ? 'primary' : 'secondary'}
        className={className}
        loading={advance.isPending && advance.variables?.id === order.id}
        onClick={() => advance.mutate({ id: order.id, next: next.status })}
      >
        {next.label}
      </Button>
    )
  }

  return (
    <div>
      <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Faturamento" value={summary.data && formatPrice(summary.data.revenue)} hint="pedidos pagos" accent />
        <StatCard label="Pedidos" value={summary.data?.totalOrders} hint="no total" />
        <StatCard label="Ticket médio" value={summary.data && formatPrice(summary.data.averageTicket)} hint="por pedido pago" />
        <StatCard
          label="Para despachar"
          value={summary.data?.awaitingDispatch}
          hint={summary.data ? `${summary.data.ordersByStatus.PENDING_PAYMENT} aguardando pagamento` : ''}
        />
      </div>
      <div className="mb-6 flex flex-wrap gap-2">
        {FILTERS.map((filter) => (
          <button
            key={filter || 'all'}
            onClick={() => {
              setStatus(filter)
              setPage(0)
            }}
            aria-pressed={status === filter}
            className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
              status === filter ? 'bg-ink text-white' : 'bg-surface text-ink ring-1 ring-inset ring-line-strong hover:bg-sunken'
            }`}
          >
            {filter ? STATUS_LABEL[filter] : 'Todos'}
            {summary.data && (
              <span className={`ml-1.5 text-xs ${status === filter ? 'text-white/75' : 'text-muted'}`}>
                {filter ? summary.data.ordersByStatus[filter] : summary.data.totalOrders}
              </span>
            )}
          </button>
        ))}
      </div>
      {advance.isError && (
        <div className="mb-4">
          <ErrorState message={advance.error.message} />
        </div>
      )}

      {orders.isPending ? (
        <ListSkeleton label="Carregando os pedidos" />
      ) : orders.isError ? (
        <ErrorState message={orders.error.message} onRetry={() => orders.refetch()} />
      ) : orders.data.content.length === 0 ? (
        <EmptyState icon="receipt" title="Nenhum pedido aqui" description="Não há pedidos com esse status." />
      ) : (
        <>
          {/* Abaixo de lg a tabela não cabe: cada pedido vira um card, com a ação sempre à vista. */}
          <ul className="grid gap-3 md:grid-cols-2 lg:hidden">
            {orders.data.content.map((order) => (
              <li key={order.id} className="flex flex-col gap-3 card p-4">
                <div className="flex items-center justify-between gap-3">
                  <Link to={`/orders/${order.id}`} className="py-2 font-semibold text-brand hover:text-brand-strong">
                    Pedido #{order.id}
                  </Link>
                  <StatusBadge status={order.status} />
                </div>
                <div className="flex items-end justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-ink">{order.customer.name}</p>
                    <p className="truncate text-xs text-muted">{order.customer.email}</p>
                    <p className="mt-1 text-xs text-muted">{formatDateTime(order.createdAt)}</p>
                  </div>
                  <p className="shrink-0 font-bold">{formatPrice(order.total)}</p>
                </div>
                {nextAction(order, 'mt-auto min-h-11 w-full')}
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto card lg:block">
            <table className="w-full text-sm">
              <thead className="border-b border-line bg-sunken/60 text-left text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-5 py-3 font-medium">Pedido</th>
                  <th className="px-5 py-3 font-medium">Cliente</th>
                  <th className="px-5 py-3 font-medium">Data</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 text-right font-medium">Total</th>
                  <th className="px-5 py-3 text-right font-medium">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {orders.data.content.map((order) => (
                  <tr key={order.id} className="hover:bg-sunken">
                    <td className="px-5 py-3">
                      <Link to={`/orders/${order.id}`} className="font-semibold text-brand hover:text-brand-strong">
                        #{order.id}
                      </Link>
                    </td>
                    <td className="px-5 py-3">
                      <p className="font-medium text-ink">{order.customer.name}</p>
                      <p className="text-xs text-muted">{order.customer.email}</p>
                    </td>
                    <td className="px-5 py-3 text-muted">{formatDateTime(order.createdAt)}</td>
                    <td className="px-5 py-3">
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="px-5 py-3 text-right font-semibold">{formatPrice(order.total)}</td>
                    <td className="px-5 py-3 text-right">
                      {nextAction(order, 'px-3 py-1.5 text-xs')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} totalPages={orders.data.totalPages} onChange={setPage} />
        </>
      )}
    </div>
  )
}

function StatCard({ label, value, hint, accent = false }: { label: string; value?: string | number; hint: string; accent?: boolean }) {
  return (
    <div className={`p-4 sm:p-5 ${accent ? 'rounded-card bg-ink text-white' : 'card'}`}>
      <p className={`text-sm font-medium ${accent ? 'text-white/75' : 'text-muted'}`}>{label}</p>
      {value === undefined ? (
        <Skeleton className="mt-2 h-8 w-24" />
      ) : (
        <p className={`mt-1 font-display text-xl font-semibold sm:text-3xl ${accent ? 'text-mustard' : ''}`}>{value}</p>
      )}
      <p className={`mt-1 text-xs ${accent ? 'text-white/75' : 'text-muted'}`}>{hint}</p>
    </div>
  )
}
