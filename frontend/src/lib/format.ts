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

export const STATUS_STYLE: Record<OrderStatus, string> = {
  PENDING_PAYMENT: 'bg-amber-400/10 text-amber-300 ring-amber-400/30',
  PAID: 'bg-sky-400/10 text-sky-300 ring-sky-400/30',
  SHIPPED: 'bg-violet-400/10 text-violet-300 ring-violet-400/30',
  DELIVERED: 'bg-emerald-400/10 text-emerald-300 ring-emerald-400/30',
  CANCELLED: 'bg-stone-400/10 text-stone-300 ring-stone-400/30',
  EXPIRED: 'bg-rose-400/10 text-rose-300 ring-rose-400/30',
}

export function describeActor(changedBy: string) {
  if (changedBy === 'system') return 'sistema'
  if (changedBy.startsWith('gateway:')) return `gateway (${changedBy.slice(8)})`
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
