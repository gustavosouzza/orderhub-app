import { Link, useSearchParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'
import type { Order } from '../lib/types'
import { formatPrice } from '../lib/format'
import { Spinner } from '../components/ui'

/**
 * A volta do checkout não prova que o pagamento foi aprovado: quem confirma é o webhook.
 * Por isso a página consulta o pedido até ele ficar PAID.
 */
export function CheckoutSuccessPage() {
  const [params] = useSearchParams()
  const id = params.get('order')
  const order = useQuery({
    queryKey: ['order', id],
    queryFn: () => api<Order>(`/orders/${id}`, { auth: true }),
    enabled: !!id,
    refetchInterval: (query) => (query.state.data?.status === 'PENDING_PAYMENT' ? 2000 : false),
  })
  const paid = order.data && order.data.status !== 'PENDING_PAYMENT'

  return (
    <div className="mx-auto max-w-lg rounded-2xl bg-stone-900 p-10 text-center ring-1 ring-stone-800">
      {paid ? (
        <>
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-emerald-500/15 text-2xl text-emerald-300">✓</div>
          <h1 className="title-display mt-5 text-4xl">Pagamento confirmado!</h1>
          <p className="mt-2 text-stone-400">
            O pedido #{order.data.id} de {formatPrice(order.data.total)} foi pago e já está sendo preparado.
          </p>
        </>
      ) : (
        <>
          <Spinner className="mx-auto size-10 text-orange-400" />
          <h1 className="title-display mt-5 text-4xl">Confirmando o pagamento...</h1>
          <p className="mt-2 text-stone-400">Estamos esperando a confirmação do gateway. Isso leva poucos segundos.</p>
        </>
      )}
      <div className="mt-8 flex justify-center gap-3">
        <Link to={`/orders/${id}`} className="rounded-lg bg-orange-400 px-4 py-2.5 text-sm font-semibold text-stone-950 hover:bg-orange-300">
          Ver pedido
        </Link>
        <Link to="/" className="rounded-lg px-4 py-2.5 text-sm font-semibold text-stone-300 ring-1 ring-stone-700 hover:bg-stone-800/60">
          Continuar comprando
        </Link>
      </div>
    </div>
  )
}

export function CheckoutCancelPage() {
  const [params] = useSearchParams()
  const id = params.get('order')
  return (
    <div className="mx-auto max-w-lg rounded-2xl bg-stone-900 p-10 text-center ring-1 ring-stone-800">
      <h1 className="title-display text-4xl">Pagamento não concluído</h1>
      <p className="mt-2 text-stone-400">
        O pedido #{id} continua aguardando pagamento por alguns minutos. Você pode pagar ou cancelar na página do pedido.
      </p>
      <Link to={`/orders/${id}`} className="mt-8 inline-block rounded-lg bg-orange-400 px-4 py-2.5 text-sm font-semibold text-stone-950 hover:bg-orange-300">
        Ir para o pedido
      </Link>
    </div>
  )
}

export function NotFoundPage() {
  return (
    <div className="py-20 text-center">
      <p className="text-sm font-semibold text-orange-400">404</p>
      <h1 className="title-display mt-2 text-5xl">Página não encontrada</h1>
      <Link to="/" className="mt-6 inline-block font-semibold text-orange-400">
        Voltar para a loja →
      </Link>
    </div>
  )
}
