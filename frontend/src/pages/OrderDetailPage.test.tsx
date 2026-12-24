import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { OrderDetailPage } from './OrderDetailPage'
import { mockFetch, renderWithProviders } from '../test/renderWithProviders'

const customer = { id: 2, name: 'Cliente Demo', email: 'cliente@orderhub.dev' }
const order = (status: string) => ({
  id: 7,
  status,
  total: 28.9,
  createdAt: '2026-12-20T12:00:00Z',
  updatedAt: '2026-12-20T12:00:00Z',
  expiresAt: '2026-12-20T12:30:00Z',
  customer,
  items: [],
  history: [],
})

describe('OrderDetailPage', () => {
  beforeEach(() => {
    localStorage.setItem('orderhub.auth', JSON.stringify({ accessToken: 'a', refreshToken: 'r', user: { ...customer, role: 'CUSTOMER' } }))
  })
  afterEach(() => vi.unstubAllGlobals())

  it('só cancela o pedido depois da confirmação', async () => {
    const fetch = mockFetch((url) => ({ status: 200, body: order(url.endsWith('/cancel') ? 'CANCELLED' : 'PENDING_PAYMENT') }))
    const cancelled = () => fetch.mock.calls.some(([url]) => String(url).endsWith('/cancel'))
    renderWithProviders(<OrderDetailPage />, { route: '/orders/7', path: '/orders/:id' })

    await userEvent.click(await screen.findByRole('button', { name: 'Cancelar pedido' }))
    await userEvent.click(screen.getByRole('button', { name: 'Voltar' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(cancelled()).toBe(false)

    await userEvent.click(screen.getByRole('button', { name: 'Cancelar pedido' }))
    await userEvent.click(screen.getByRole('button', { name: 'Sim, cancelar' }))
    await waitFor(() => expect(screen.getByText('Pedido cancelado')).toBeInTheDocument())
    expect(cancelled()).toBe(true)
  })
})
