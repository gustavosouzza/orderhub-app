import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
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

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => loadSession()?.user ?? null)

  useEffect(() => {
    const sync = () => setUser(loadSession()?.user ?? null)
    window.addEventListener('orderhub:session', sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener('orderhub:session', sync)
      window.removeEventListener('storage', sync)
    }
  }, [])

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
