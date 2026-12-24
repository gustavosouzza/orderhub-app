import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AdminProductsPage } from './AdminProductsPage'
import { ToastProvider } from '../../components/Toast'
import { mockFetch, renderWithProviders } from '../../test/renderWithProviders'

const category = { id: 1, name: 'Lanches' }
const product = (id: number, name: string) => ({ id, name, description: null, price: 10, stock: 9, imageUrl: null, active: true, category })

function setup(write: { status: number; body?: unknown } = { status: 200, body: {} }) {
  const fetch = mockFetch((url, init) => {
    if (init?.method && init.method !== 'GET') return write
    if (url.endsWith('/categories')) return { status: 200, body: [category] }
    return { status: 200, body: { content: [product(1, 'X-Burger'), product(2, 'X-Bacon')], page: 0, size: 10, totalElements: 2, totalPages: 1 } }
  })
  renderWithProviders(
    <ToastProvider>
      <AdminProductsPage />
    </ToastProvider>,
  )
  return fetch
}

describe('AdminProductsPage', () => {
  beforeEach(() => {
    localStorage.setItem('orderhub.auth', JSON.stringify({ accessToken: 'a', refreshToken: 'r', user: { id: 1, name: 'Admin', role: 'ADMIN' } }))
  })
  afterEach(() => vi.unstubAllGlobals())

  it('abre cada item com os próprios dados e salva a foto', async () => {
    const fetch = setup()
    // Primeiros botões: os cards, na ordem dos itens.
    const [first, second] = await screen.findAllByRole('button', { name: 'Editar' })
    await userEvent.click(first)
    expect(screen.getByLabelText('Nome')).toHaveValue('X-Burger')
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))

    await userEvent.click(second)
    expect(screen.getByRole('dialog', { name: 'Editar X-Bacon' })).toBeInTheDocument()
    expect(screen.getByLabelText('Nome')).toHaveValue('X-Bacon')
    await userEvent.type(screen.getByLabelText('Endereço da foto (opcional)'), '/produtos/x-bacon.jpg')
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    const [url, init] = fetch.mock.calls.find(([, options]) => options?.method === 'PUT')!
    expect(String(url)).toMatch(/\/admin\/products\/2$/)
    expect(JSON.parse(String(init?.body))).toMatchObject({ name: 'X-Bacon', price: 10, stock: 9, imageUrl: '/produtos/x-bacon.jpg', categoryId: 1 })
  })

  it('explica os campos vazios sem chamar a API', async () => {
    const fetch = setup()
    await screen.findByRole('option', { name: 'Lanches' })
    await userEvent.click(screen.getByRole('button', { name: 'Novo item' }))
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))

    expect(screen.getByText('Informe o nome.')).toBeInTheDocument()
    expect(screen.getByText('Informe o preço.')).toBeInTheDocument()
    expect(screen.getByText('Informe o estoque.')).toBeInTheDocument()
    expect(fetch.mock.calls.some(([, options]) => options?.method === 'POST')).toBe(false)
  })

  it('confirma antes de desativar e avisa se a API recusar', async () => {
    const fetch = setup({ status: 500, body: { detail: 'Falha ao desativar' } })
    await userEvent.click((await screen.findAllByRole('button', { name: 'Desativar' }))[0])
    expect(fetch.mock.calls.some(([, options]) => options?.method === 'DELETE')).toBe(false)

    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Desativar item' }))
    expect(await screen.findByText('Falha ao desativar')).toBeInTheDocument()
  })

  it('busca e filtra por categoria na API', async () => {
    const fetch = setup()
    await screen.findByRole('option', { name: 'Lanches' })
    await userEvent.type(screen.getByLabelText('Buscar item'), 'bacon')
    await userEvent.selectOptions(screen.getByLabelText('Filtrar por categoria'), 'Lanches')

    await waitFor(() => expect(fetch.mock.calls.some(([url]) => /q=bacon&category=1/.test(String(url)))).toBe(true))
  })
})
