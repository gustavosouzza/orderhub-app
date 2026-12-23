import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { OrderReviewCard } from './OrderReviewCard.tsx'
import { mockFetch, renderWithProviders } from '../test/renderWithProviders'

const saved = {
  id: 1,
  orderId: 7,
  rating: 5,
  comment: 'Chegou quentinho',
  createdAt: '2026-12-20T12:00:00Z',
  customerName: 'Cliente Demo',
}

describe('OrderReviewCard', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('envia a nota e o comentário e depois mostra a avaliação', async () => {
    const fetch = mockFetch((_url, init) =>
      init?.method === 'POST' ? { status: 201, body: saved } : { status: 204 },
    )
    renderWithProviders(<OrderReviewCard orderId={7} isOwner />)

    const send = await screen.findByRole('button', { name: 'Enviar avaliação' })
    expect(send).toBeDisabled()

    await userEvent.click(screen.getByRole('radio', { name: '5 estrelas: Excelente' }))
    await userEvent.type(screen.getByLabelText('Comentário (opcional)'), 'Chegou quentinho')
    await userEvent.click(send)

    expect(await screen.findByText('Sua avaliação')).toBeInTheDocument()
    expect(screen.getByText('“Chegou quentinho”')).toBeInTheDocument()
    const post = fetch.mock.calls.find(([, init]) => init?.method === 'POST')
    expect(String(post?.[0])).toContain('/api/v1/orders/7/review')
    expect(JSON.parse(String(post?.[1]?.body))).toEqual({ rating: 5, comment: 'Chegou quentinho' })
  })

  it('para o admin, avisa quando o cliente ainda não avaliou', async () => {
    mockFetch(() => ({ status: 204 }))
    renderWithProviders(<OrderReviewCard orderId={7} isOwner={false} />)

    expect(await screen.findByText('O cliente ainda não avaliou este pedido.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Enviar avaliação' })).not.toBeInTheDocument()
  })
})
