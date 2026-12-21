import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { LoginPage } from './AuthPages'
import { mockFetch, renderWithProviders } from '../test/renderWithProviders'

describe('LoginPage', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('preenche a conta de demonstração e faz login', async () => {
    const fetchMock = mockFetch(() => ({
      status: 200,
      body: {
        accessToken: 'a',
        refreshToken: 'r',
        tokenType: 'Bearer',
        expiresIn: 900,
        user: { id: 2, name: 'Cliente Demo', email: 'cliente@orderhub.dev', role: 'CUSTOMER', createdAt: '' },
      },
    }))
    renderWithProviders(<LoginPage />)

    await userEvent.click(screen.getByRole('button', { name: 'Cliente' }))
    expect(screen.getByLabelText('E-mail')).toHaveValue('cliente@orderhub.dev')

    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))

    await waitFor(() => expect(localStorage.getItem('orderhub.auth')).toContain('Cliente Demo'))
    const [url, init] = fetchMock.mock.calls[0]
    expect(String(url)).toMatch(/\/api\/v1\/auth\/login$/)
    expect(JSON.parse(String(init?.body))).toEqual({ email: 'cliente@orderhub.dev', password: 'cliente123' })
  })

  it('mostra a mensagem da API quando a senha está errada', async () => {
    mockFetch(() => ({ status: 401, body: { title: 'Credenciais inválidas', detail: 'E-mail ou senha incorretos.' } }))
    renderWithProviders(<LoginPage />)

    await userEvent.type(screen.getByLabelText('E-mail'), 'cliente@orderhub.dev')
    await userEvent.type(screen.getByLabelText('Senha'), 'errada')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha incorretos.')
    expect(localStorage.getItem('orderhub.auth')).toBeNull()
  })
})
