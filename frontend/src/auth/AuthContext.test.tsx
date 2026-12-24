import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider, useAuth } from './AuthContext'

it('ao sair, descarta do cache os dados do usuário e mantém os públicos', () => {
  localStorage.setItem('orderhub.auth', JSON.stringify({ accessToken: 'a', refreshToken: 'r', user: { id: 2, name: 'Cliente', role: 'CUSTOMER' } }))
  const client = new QueryClient()
  client.setQueryData(['orders', 'me', 0], 'pedidos do cliente')
  client.setQueryData(['categories'], 'categorias')
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>
      <AuthProvider>{children}</AuthProvider>
    </QueryClientProvider>
  )
  const { result } = renderHook(() => useAuth(), { wrapper })

  act(() => result.current.logout())

  expect(result.current.user).toBeNull()
  expect(client.getQueryData(['orders', 'me', 0])).toBeUndefined()
  expect(client.getQueryData(['categories'])).toBe('categorias')
})
