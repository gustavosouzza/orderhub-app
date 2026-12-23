import { useState } from 'react'
import { Link } from 'react-router'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../lib/api'
import { STATUS_LABEL, formatDateTime, formatPrice } from '../../lib/format'
import type { DashboardSummary, Order, OrderStatus, OrderSummary, Page } from '../../lib/types'
import { useToast } from '../../components/Toast'
import { Button, EmptyState, ErrorState, LoadingState, Pagination, Skeleton, StatusBadge } from '../../components/ui'

const FILTERS: (OrderStatus | '')[] = ['', 'PENDING_PAYMENT', 'PAID', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'EXPIRED']

const NEXT: Partial<Record<OrderStatus, { status: OrderStatus; label: string }>> = {
  PAID: { status: 'SHIPPED', label: 'Saiu para entrega' },
  SHIPPED: { status: 'DELIVERED', label: 'Marcar como entregue' },
}

export function AdminOrdersPage() {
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
              status === filter ? 'bg-stone-50 text-stone-950' : 'bg-stone-900 text-stone-300 ring-1 ring-inset ring-stone-700 hover:bg-stone-800/60'
            }`}
          >
            {filter ? STATUS_LABEL[filter] : 'Todos'}
            {summary.data && (
              <span className={`ml-1.5 text-xs ${status === filter ? 'text-stone-600' : 'text-stone-500'}`}>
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
        <LoadingState />
      ) : orders.isError ? (
        <ErrorState message={orders.error.message} onRetry={() => orders.refetch()} />
      ) : orders.data.content.length === 0 ? (
        <EmptyState icon="receipt" title="Nenhum pedido aqui" description="Não há pedidos com esse status." />
      ) : (
        <>
          <div className="overflow-x-auto rounded-3xl bg-stone-900 ring-1 ring-stone-800">
            <table className="w-full text-sm">
              <thead className="border-b border-stone-800 bg-stone-950/40 text-left text-xs uppercase tracking-wide text-stone-400">
                <tr>
                  <th className="px-5 py-3 font-medium">Pedido</th>
                  <th className="px-5 py-3 font-medium">Cliente</th>
                  <th className="px-5 py-3 font-medium">Data</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 text-right font-medium">Total</th>
                  <th className="px-5 py-3 text-right font-medium">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-800">
                {orders.data.content.map((order) => {
                  const next = NEXT[order.status]
                  return (
                    <tr key={order.id} className="hover:bg-stone-800/60">
                      <td className="px-5 py-3">
                        <Link to={`/orders/${order.id}`} className="font-semibold text-orange-400 hover:text-orange-500">
                          #{order.id}
                        </Link>
                      </td>
                      <td className="px-5 py-3">
                        <p className="font-medium text-stone-50">{order.customer.name}</p>
                        <p className="text-xs text-stone-400">{order.customer.email}</p>
                      </td>
                      <td className="px-5 py-3 text-stone-400">{formatDateTime(order.createdAt)}</td>
                      <td className="px-5 py-3">
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="px-5 py-3 text-right font-semibold">{formatPrice(order.total)}</td>
                      <td className="px-5 py-3 text-right">
                        {next && (
                          <Button
                            variant={next.status === 'SHIPPED' ? 'primary' : 'secondary'}
                            className="px-3 py-1.5 text-xs"
                            loading={advance.isPending && advance.variables?.id === order.id}
                            onClick={() => advance.mutate({ id: order.id, next: next.status })}
                          >
                            {next.label}
                          </Button>
                        )}
                      </td>
                    </tr>
                  )
                })}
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
    <div className={`rounded-3xl p-5 ring-1 ${accent ? 'bg-black text-white ring-orange-500/30' : 'bg-stone-900 ring-stone-800'}`}>
      <p className={`text-sm font-medium ${accent ? 'text-stone-500' : 'text-stone-400'}`}>{label}</p>
      {value === undefined ? (
        <Skeleton className="mt-2 h-8 w-24" />
      ) : (
        <p className={`mt-1 text-2xl font-bold tracking-tight sm:text-3xl ${accent ? 'text-orange-400' : ''}`}>{value}</p>
      )}
      <p className={`mt-1 text-xs ${accent ? 'text-stone-400' : 'text-stone-500'}`}>{hint}</p>
    </div>
  )
}
