import type { OrderStatus } from './types'

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const dateTime = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })

export const formatPrice = (value: number) => currency.format(value)
export const formatDateTime = (iso: string) => dateTime.format(new Date(iso))

export const STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING_PAYMENT: 'Aguardando pagamento',
  PAID: 'Pago',
  SHIPPED: 'Saiu para entrega',
  DELIVERED: 'Entregue',
  CANCELLED: 'Cancelado',
  EXPIRED: 'Expirado',
}

/** O pedido ainda pode mudar de status sozinho ou pela loja, então vale consultar de novo. */
export const isOrderActive = (status: OrderStatus) => ['PENDING_PAYMENT', 'PAID', 'SHIPPED'].includes(status)

export const STATUS_STYLE: Record<OrderStatus, string> = {
  PENDING_PAYMENT: 'bg-amber-50 text-amber-800 ring-amber-600/25',
  PAID: 'bg-sky-50 text-sky-800 ring-sky-600/25',
  SHIPPED: 'bg-violet-50 text-violet-800 ring-violet-600/25',
  DELIVERED: 'bg-emerald-50 text-emerald-800 ring-emerald-600/25',
  CANCELLED: 'bg-sunken text-muted ring-line-strong',
  EXPIRED: 'bg-rose-50 text-rose-800 ring-rose-600/25',
}

/** Quem mudou o status. Com viewerEmail (visão do cliente), a equipe aparece como "loja", sem o e-mail. */
export function describeActor(changedBy: string, viewerEmail?: string) {
  if (changedBy === 'system') return 'sistema'
  if (changedBy.startsWith('gateway:')) return 'pagamento online'
  if (viewerEmail) return changedBy === viewerEmail ? 'você' : 'loja'
  return changedBy
}

/** Rótulo de cada nota da avaliação do pedido. */
export const RATING_LABEL: Record<number, string> = {
  1: 'Péssimo',
  2: 'Ruim',
  3: 'Regular',
  4: 'Bom',
  5: 'Excelente',
}
