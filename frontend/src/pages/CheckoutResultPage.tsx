import type { ReactNode } from 'react'
import { useSearchParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'
import { usePageTitle } from '../lib/usePageTitle'
import type { Order } from '../lib/types'
import { formatPrice } from '../lib/format'
import { Icon } from '../components/Icon'
import { ButtonLink, ErrorState, Spinner } from '../components/ui'

function ResultCard({ title, icon, orderId, children }: { title: string; icon?: ReactNode; orderId: string | null; children: ReactNode }) {
  return (
    <div className="card mx-auto max-w-lg p-6 text-center sm:p-10">
      {icon}
      <h1 className="title-display text-4xl">{title}</h1>
      <div className="mt-2 text-muted">{children}</div>
      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <ButtonLink to={orderId ? `/orders/${orderId}` : '/orders'}>{orderId ? 'Ver pedido' : 'Meus pedidos'}</ButtonLink>
        <ButtonLink to="/" variant="secondary">
          Voltar ao cardápio
        </ButtonLink>
      </div>
    </div>
  )
}

/**
 * A volta do checkout não prova que o pagamento foi aprovado: quem confirma é o webhook.
 * Por isso a página consulta o pedido até ele ficar PAID.
 */
export function CheckoutSuccessPage() {
  usePageTitle('Pagamento')
  const [params] = useSearchParams()
  const id = params.get('order')
  const order = useQuery({
    queryKey: ['order', id],
    queryFn: () => api<Order>(`/orders/${id}`, { auth: true }),
    enabled: !!id,
    refetchInterval: (query) => (query.state.data?.status === 'PENDING_PAYMENT' ? 2000 : false),
  })

  if (!id) {
    return (
      <ResultCard title="Pedido não informado" orderId={null}>
        O link não diz qual é o pedido. Confira o pagamento em Meus pedidos.
      </ResultCard>
    )
  }
  if (!order.data) {
    return order.isError ? (
      <ResultCard title="Não deu para conferir" orderId={id}>
        <ErrorState message={order.error.message} onRetry={() => order.refetch()} />
      </ResultCard>
    ) : (
      <ConfirmingCard orderId={id} />
    )
  }

  const { status, total } = order.data
  if (status === 'PENDING_PAYMENT') return <ConfirmingCard orderId={id} />
  if (status === 'CANCELLED' || status === 'EXPIRED') {
    return (
      <ResultCard title={status === 'CANCELLED' ? 'Pedido cancelado' : 'Pedido expirado'} orderId={id}>
        O pedido #{id} foi encerrado antes da confirmação do pagamento e não será preparado.
      </ResultCard>
    )
  }
  return (
    <ResultCard
      title="Pagamento confirmado!"
      orderId={id}
      icon={
        <div className="mx-auto mb-5 flex size-14 items-center justify-center rounded-full bg-success-soft text-success">
          <Icon name="check" className="size-7" strokeWidth={2.5} />
        </div>
      }
    >
      O pagamento de {formatPrice(total)} do pedido #{id} foi aprovado.
    </ResultCard>
  )
}

function ConfirmingCard({ orderId }: { orderId: string }) {
  return (
    <ResultCard title="Confirmando o pagamento..." orderId={orderId} icon={<Spinner className="mx-auto mb-5 size-10 text-brand" />}>
      Isso costuma levar poucos segundos. Se demorar, acompanhe pela página do pedido.
    </ResultCard>
  )
}

export function CheckoutCancelPage() {
  usePageTitle('Pagamento não concluído')
  const [params] = useSearchParams()
  const id = params.get('order')
  return (
    <ResultCard title="Pagamento não concluído" orderId={id}>
      {id ? `O pedido #${id} continua` : 'Seu pedido continua'} aguardando pagamento por alguns minutos. Você pode pagar ou cancelar na página do pedido.
    </ResultCard>
  )
}

export function NotFoundPage() {
  usePageTitle('Página não encontrada')
  return (
    <div className="py-20 text-center">
      <p className="text-sm font-semibold text-brand">404</p>
      <h1 className="title-display mt-2 text-5xl">Página não encontrada</h1>
      <ButtonLink to="/" className="mt-6">
        Voltar ao cardápio
      </ButtonLink>
    </div>
  )
}
