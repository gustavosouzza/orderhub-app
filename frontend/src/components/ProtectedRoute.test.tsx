import { screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { render } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider } from '../auth/AuthContext'
import { ProtectedRoute } from './ProtectedRoute'

function renderAt(route: string) {
  render(
    <MemoryRouter initialEntries={[route]}>
      <QueryClientProvider client={new QueryClient()}>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<p>Loja</p>} />
            <Route path="/login" element={<p>Página de login</p>} />
            <Route element={<ProtectedRoute />}>
              <Route path="/orders" element={<p>Meus pedidos</p>} />
            </Route>
            <Route element={<ProtectedRoute admin />}>
              <Route path="/admin" element={<p>Painel admin</p>} />
            </Route>
          </Routes>
        </AuthProvider>
      </QueryClientProvider>
    </MemoryRouter>,
  )
}

function loginAs(role: 'CUSTOMER' | 'ADMIN') {
  localStorage.setItem(
    'orderhub.auth',
    JSON.stringify({ accessToken: 'a', refreshToken: 'r', user: { id: 1, name: 'X', email: 'x@x.dev', role } }),
  )
}

describe('ProtectedRoute', () => {
  it('manda para o login quem não está logado', () => {
    renderAt('/orders')
    expect(screen.getByText('Página de login')).toBeInTheDocument()
  })

  it('deixa o cliente ver os próprios pedidos', () => {
    loginAs('CUSTOMER')
    renderAt('/orders')
    expect(screen.getByText('Meus pedidos')).toBeInTheDocument()
  })

  it('não deixa cliente entrar no painel admin', () => {
    loginAs('CUSTOMER')
    renderAt('/admin')
    expect(screen.getByText('Loja')).toBeInTheDocument()
  })

  it('deixa o admin entrar no painel', () => {
    loginAs('ADMIN')
    renderAt('/admin')
    expect(screen.getByText('Painel admin')).toBeInTheDocument()
  })
})
