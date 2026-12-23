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
  PENDING_PAYMENT: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  PAID: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  SHIPPED: 'bg-violet-50 text-violet-700 ring-violet-600/20',
  DELIVERED: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  CANCELLED: 'bg-zinc-100 text-zinc-600 ring-zinc-500/20',
  EXPIRED: 'bg-rose-50 text-rose-700 ring-rose-600/20',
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
