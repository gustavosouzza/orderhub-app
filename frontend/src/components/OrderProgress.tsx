import type { OrderStatus, StatusChange } from '../lib/types'
import { formatDateTime } from '../lib/format'

const STEPS: { status: OrderStatus; label: string; path: string }[] = [
  { status: 'PENDING_PAYMENT', label: 'Pedido feito', path: 'M7 3h10v18l-2.5-1.5L12 21l-2.5-1.5L7 21V3Zm3 5h4m-4 4h4' },
  { status: 'PAID', label: 'Pagamento aprovado', path: 'M3 7h18v10H3zM3 11h18' },
  { status: 'SHIPPED', label: 'Saiu para entrega', path: 'M3 7h11v9H3zM14 10h4l3 3v3h-7M7 19a2 2 0 1 0 0-.01M17 19a2 2 0 1 0 0-.01' },
  { status: 'DELIVERED', label: 'Entregue', path: 'M5 12l4 4 10-10' },
]

/** Barra de progresso do pedido. Pedidos cancelados ou expirados mostram um aviso no lugar. */
export function OrderProgress({ status, history }: { status: OrderStatus; history: StatusChange[] }) {
  if (status === 'CANCELLED' || status === 'EXPIRED') {
    return (
      <div className="rounded-3xl bg-stone-900 p-5 ring-1 ring-stone-800">
        <p className="font-semibold text-stone-50">{status === 'CANCELLED' ? 'Pedido cancelado' : 'Pedido expirado'}</p>
        <p className="mt-1 text-sm text-stone-400">
          {status === 'CANCELLED'
            ? 'O pedido foi cancelado antes do pagamento e os itens voltaram ao estoque.'
            : 'O prazo de pagamento acabou e os itens voltaram ao estoque.'}
        </p>
      </div>
    )
  }

  const current = STEPS.findIndex((step) => step.status === status)
  const when = (target: OrderStatus) => history.find((change) => change.to === target)?.changedAt

  return (
    <ol className="grid grid-cols-4 rounded-3xl bg-stone-900 p-5 ring-1 ring-stone-800 sm:p-6" aria-label="Progresso do pedido">
      {STEPS.map((step, index) => {
        const done = index <= current
        const active = index === current
        const date = when(step.status)
        return (
          <li key={step.status} className="relative flex flex-col items-center text-center" aria-current={active ? 'step' : undefined}>
            {index > 0 && (
              <span
                className={`absolute right-1/2 top-5 h-0.5 w-full -translate-y-1/2 ${index <= current ? 'bg-orange-500' : 'bg-stone-800'}`}
                aria-hidden="true"
              />
            )}
            <span
              className={`relative flex size-10 items-center justify-center rounded-full transition ${
                done ? 'bg-orange-400 text-stone-950 shadow-md shadow-orange-500/20' : 'bg-stone-800 text-stone-500'
              } ${active ? 'ring-4 ring-orange-500/20' : ''}`}
            >
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={step.path} />
              </svg>
            </span>
            <span className={`mt-3 text-xs font-semibold sm:text-sm ${done ? 'text-stone-50' : 'text-stone-500'}`}>{step.label}</span>
            <span className="mt-0.5 hidden text-xs text-stone-400 sm:block">{date ? formatDateTime(date) : '—'}</span>
          </li>
        )
      })}
    </ol>
  )
}
