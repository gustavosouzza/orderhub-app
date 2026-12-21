import type { TokenResponse } from './types'

export const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:8080').replace(/\/$/, '')
const STORAGE_KEY = 'orderhub.auth'

/** Erro no formato ProblemDetail (RFC 7807) devolvido pela API. */
export class ApiError extends Error {
  readonly status: number
  readonly title: string
  readonly fieldErrors: Record<string, string>

  constructor(status: number, title: string, detail: string, fieldErrors: Record<string, string> = {}) {
    super(detail)
    this.status = status
    this.title = title
    this.fieldErrors = fieldErrors
  }
}

export function loadSession(): TokenResponse | null {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as TokenResponse
  } catch {
    return null
  }
}

export function saveSession(session: TokenResponse | null) {
  if (session) localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
  else localStorage.removeItem(STORAGE_KEY)
  window.dispatchEvent(new Event('orderhub:session'))
}

let refreshing: Promise<TokenResponse | null> | null = null

async function refreshSession(): Promise<TokenResponse | null> {
  const session = loadSession()
  if (!session) return null
  refreshing ??= fetch(`${API_URL}/api/v1/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken: session.refreshToken }),
  })
    .then(async (res) => {
      if (!res.ok) return null
      const next = (await res.json()) as TokenResponse
      saveSession(next)
      return next
    })
    .catch(() => null)
    .finally(() => {
      refreshing = null
    })
  return refreshing
}

interface RequestOptions {
  method?: string
  body?: unknown
  auth?: boolean
}

/** Faz a chamada à API; com auth, renova o token uma vez se ele tiver expirado. */
export async function api<T>(path: string, { method = 'GET', body, auth = false }: RequestOptions = {}): Promise<T> {
  const send = (token?: string) =>
    fetch(`${API_URL}/api/v1${path}`, {
      method,
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })

  let response: Response
  try {
    response = await send(auth ? loadSession()?.accessToken : undefined)
    if (auth && response.status === 401) {
      const renewed = await refreshSession()
      if (!renewed) {
        saveSession(null)
        throw new ApiError(401, 'Sessão expirada', 'Sua sessão expirou. Entre novamente.')
      }
      response = await send(renewed.accessToken)
    }
  } catch (error) {
    if (error instanceof ApiError) throw error
    throw new ApiError(0, 'Sem conexão', 'Não foi possível falar com o servidor. Tente de novo em instantes.')
  }

  if (!response.ok) {
    const problem = await response.json().catch(() => ({}))
    throw new ApiError(
      response.status,
      problem.title ?? 'Erro',
      problem.detail ?? 'Algo deu errado. Tente novamente.',
      problem.errors ?? {},
    )
  }
  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}
