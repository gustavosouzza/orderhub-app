import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { CartPage } from './CartPage'
import { CheckoutSuccessPage } from './CheckoutResultPage'
import { OrderDetailPage } from './OrderDetailPage'
import type { OrderStatus } from '../lib/types'
import { mockFetch, renderWithProviders } from '../test/renderWithProviders'

const customer = { id: 2, name: 'Cliente Demo', email: 'cliente@orderhub.dev' }

const order = (status: OrderStatus) => ({
  id: 7,
  status,
  total: 28.9,
  createdAt: '2026-12-20T12:00:00Z',
  updatedAt: '2026-12-20T12:00:00Z',
  expiresAt: '2026-12-20T12:30:00Z',
  customer,
  items: [{ productId: 1, productName: 'X-Burger', unitPrice: 28.9, quantity: 1, subtotal: 28.9, imageUrl: null }],
  history: [],
})

beforeEach(() => {
  localStorage.setItem('orderhub.auth', JSON.stringify({ accessToken: 'a', refreshToken: 'r', user: { ...customer, role: 'CUSTOMER' } }))
})
afterEach(() => vi.unstubAllGlobals())

describe('fechar o pedido', () => {
  it('leva ao pedido criado, com o erro, quando o checkout não abre', async () => {
    localStorage.setItem(
      'orderhub.cart',
      JSON.stringify([{ productId: 1, name: 'X-Burger', price: 28.9, stock: 5, category: 'Lanches', quantity: 1 }]),
    )
    mockFetch((url) => (url.endsWith('/checkout') ? { status: 502, body: { detail: 'Gateway fora' } } : { status: 200, body: order('PENDING_PAYMENT') }))
    renderWithProviders(
      <Routes>
        <Route path="/cart" element={<CartPage />} />
        <Route path="/orders/:id" element={<OrderDetailPage />} />
      </Routes>,
      { route: '/cart' },
    )

    await userEvent.click(screen.getByRole('button', { name: 'Fechar pedido e pagar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('não conseguimos abrir o pagamento')
    expect(screen.getByRole('button', { name: 'Pagar agora' })).toBeInTheDocument()
    expect(localStorage.getItem('orderhub.cart')).toBe('[]')
  })
})

describe('volta do pagamento', () => {
  it.each<[OrderStatus, string]>([
    ['PAID', 'Pagamento confirmado!'],
    ['PENDING_PAYMENT', 'Confirmando o pagamento...'],
    ['EXPIRED', 'Pedido expirado'],
    ['CANCELLED', 'Pedido cancelado'],
  ])('com o pedido %s mostra "%s"', async (status, title) => {
    mockFetch(() => ({ status: 200, body: order(status) }))
    renderWithProviders(<CheckoutSuccessPage />, { route: '/checkout/success?order=7' })

    expect(await screen.findByRole('heading', { name: title })).toBeInTheDocument()
  })

  it('mostra o erro em vez de carregar para sempre', async () => {
    mockFetch(() => ({ status: 404, body: { detail: 'Pedido não encontrado.' } }))
    renderWithProviders(<CheckoutSuccessPage />, { route: '/checkout/success?order=99' })

    expect(await screen.findByRole('alert')).toHaveTextContent('Pedido não encontrado.')
  })

  it('avisa quando o link não traz o pedido', () => {
    renderWithProviders(<CheckoutSuccessPage />, { route: '/checkout/success' })

    expect(screen.getByRole('link', { name: 'Meus pedidos' })).toHaveAttribute('href', '/orders')
  })
})
