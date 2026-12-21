import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CatalogPage } from './CatalogPage'
import { ToastProvider } from '../components/Toast'
import { mockFetch, renderWithProviders } from '../test/renderWithProviders'

const burger = {
  id: 1,
  name: 'X-Burger artesanal',
  description: 'Blend de 150 g',
  price: 32.9,
  stock: 2,
  imageUrl: null,
  active: true,
  category: { id: 1, name: 'Lanches' },
}

describe('CatalogPage', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('adiciona ao carrinho, avisa e troca o botão por um seletor de quantidade', async () => {
    mockFetch((url) =>
      url.includes('/categories')
        ? { status: 200, body: [{ id: 1, name: 'Lanches' }] }
        : { status: 200, body: { content: [burger], page: 0, size: 8, totalElements: 1, totalPages: 1 } },
    )
    renderWithProviders(
      <ToastProvider>
        <CatalogPage />
      </ToastProvider>,
    )

    await userEvent.click(await screen.findByRole('button', { name: 'Adicionar' }))

    expect(screen.getByRole('status', { name: '' })).toHaveTextContent('X-Burger artesanal foi para o carrinho')
    expect(screen.getByLabelText('Quantidade de X-Burger artesanal')).toHaveTextContent('1')

    await userEvent.click(screen.getByLabelText('Aumentar X-Burger artesanal'))
    expect(screen.getByLabelText('Aumentar X-Burger artesanal')).toBeDisabled()
    expect(screen.getByText('Últimas 2')).toBeInTheDocument()
  })
})
