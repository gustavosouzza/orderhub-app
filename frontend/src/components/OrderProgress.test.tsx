import { render, screen } from '@testing-library/react'
import { OrderProgress } from './OrderProgress'
import type { StatusChange } from '../lib/types'

const history: StatusChange[] = [
  { from: null, to: 'PENDING_PAYMENT', changedBy: 'cliente@orderhub.dev', changedAt: '2026-12-16T10:00:00Z' },
  { from: 'PENDING_PAYMENT', to: 'PAID', changedBy: 'gateway:stripe', changedAt: '2026-12-16T10:01:00Z' },
]

describe('OrderProgress', () => {
  it('marca a etapa atual do pedido', () => {
    render(<OrderProgress status="PAID" history={history} />)

    const current = screen.getByText('Pagamento aprovado').closest('li')
    expect(current).toHaveAttribute('aria-current', 'step')
    expect(screen.getByText('Entregue').closest('li')).not.toHaveAttribute('aria-current')
  })

  it('mostra aviso em vez da barra quando o pedido foi cancelado', () => {
    render(<OrderProgress status="CANCELLED" history={history} />)

    expect(screen.getByText('Pedido cancelado')).toBeInTheDocument()
    expect(screen.queryByLabelText('Progresso do pedido')).not.toBeInTheDocument()
  })
})
