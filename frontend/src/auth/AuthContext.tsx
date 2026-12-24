import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { api, loadSession, saveSession } from '../lib/api'
import type { TokenResponse, User } from '../lib/types'

interface AuthContextValue {
  user: User | null
  isAdmin: boolean
  login: (email: string, password: string) => Promise<User>
  register: (name: string, email: string, password: string) => Promise<User>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

/** Consultas iguais para todo mundo; o resto do cache pertence a quem está logado. */
const PUBLIC_QUERIES = ['products', 'categories']

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [user, setUser] = useState<User | null>(() => loadSession()?.user ?? null)

  useEffect(() => {
    let currentId = loadSession()?.user.id
    const sync = () => {
      const next = loadSession()?.user ?? null
      // Trocou de usuário: os dados do anterior não podem aparecer para o próximo.
      if (next?.id !== currentId) {
        currentId = next?.id
        queryClient.removeQueries({ predicate: (query) => !PUBLIC_QUERIES.includes(String(query.queryKey[0])) })
      }
      setUser(next)
    }
    window.addEventListener('orderhub:session', sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener('orderhub:session', sync)
      window.removeEventListener('storage', sync)
    }
  }, [queryClient])

  const login = useCallback(async (email: string, password: string) => {
    const session = await api<TokenResponse>('/auth/login', { method: 'POST', body: { email, password } })
    saveSession(session)
    return session.user
  }, [])

  const register = useCallback(async (name: string, email: string, password: string) => {
    const session = await api<TokenResponse>('/auth/register', { method: 'POST', body: { name, email, password } })
    saveSession(session)
    return session.user
  }, [])

  const logout = useCallback(() => saveSession(null), [])

  const value = useMemo(
    () => ({ user, isAdmin: user?.role === 'ADMIN', login, register, logout }),
    [user, login, register, logout],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth precisa estar dentro de AuthProvider')
  return context
}
