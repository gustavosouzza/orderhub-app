import type { OrderStatus, StatusChange } from '../lib/types'
import { formatDateTime } from '../lib/format'
import { Icon, type IconName } from './Icon'

const STEPS: { status: OrderStatus; label: string; icon: IconName }[] = [
  { status: 'PENDING_PAYMENT', label: 'Pedido feito', icon: 'receipt' },
  { status: 'PAID', label: 'Pagamento aprovado', icon: 'card' },
  { status: 'SHIPPED', label: 'Saiu para entrega', icon: 'truck' },
  { status: 'DELIVERED', label: 'Entregue', icon: 'check' },
]

/** Barra de progresso do pedido. Pedidos cancelados ou expirados mostram um aviso no lugar. */
export function OrderProgress({ status, history }: { status: OrderStatus; history: StatusChange[] }) {
  if (status === 'CANCELLED' || status === 'EXPIRED') {
    return (
      <div className="card p-5">
        <p className="font-semibold text-ink">{status === 'CANCELLED' ? 'Pedido cancelado' : 'Pedido expirado'}</p>
        <p className="mt-1 text-sm text-muted">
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
    <ol className="grid grid-cols-4 card p-5 sm:p-6" aria-label="Progresso do pedido">
      {STEPS.map((step, index) => {
        const done = index <= current
        const active = index === current
        const date = when(step.status)
        return (
          <li key={step.status} className="relative flex flex-col items-center text-center" aria-current={active ? 'step' : undefined}>
            {index > 0 && (
              <span
                className={`absolute left-[calc(-50%+1.5rem)] right-[calc(50%+1.5rem)] top-5 h-0.5 -translate-y-1/2 ${index <= current ? 'bg-brand' : 'bg-sunken'}`}
                aria-hidden="true"
              />
            )}
            <span
              className={`relative flex size-10 items-center justify-center rounded-full transition ${
                done ? 'bg-brand text-white' : 'bg-sunken text-muted'
              } ${active ? 'ring-4 ring-brand/20' : ''}`}
            >
              <Icon name={step.icon} />
            </span>
            <span className={`mt-3 text-xs font-semibold sm:text-sm ${done ? 'text-ink' : 'text-muted'}`}>{step.label}</span>
            <span className="mt-0.5 hidden text-xs text-muted sm:block">{date ? formatDateTime(date) : '—'}</span>
          </li>
        )
      })}
    </ol>
  )
}
