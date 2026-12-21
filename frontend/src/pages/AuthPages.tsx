import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext'
import { ApiError } from '../lib/api'
import { Button, Field, inputClass } from '../components/ui'
import { FoodArt } from '../components/FoodArt'

function AuthCard({ title, subtitle, children }: { title: string; subtitle: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl bg-white shadow-xl shadow-zinc-900/5 ring-1 ring-zinc-200/70 lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-zinc-950 p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -left-20 -top-20 size-72 rounded-full bg-orange-600/40 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-24 -right-16 size-72 rounded-full bg-amber-400/20 blur-3xl" aria-hidden="true" />
        <p className="relative text-sm font-semibold text-orange-300">OrderHub</p>
        <div className="relative">
          <FoodArt name="X-Burger" category="Lanches" className="mb-8 aspect-[4/3] w-64 rounded-3xl" />
          <h2 className="text-3xl font-extrabold leading-tight tracking-tight">Do pedido à entrega, sem perder nenhuma etapa.</h2>
          <ul className="mt-6 space-y-3 text-sm text-zinc-300">
            {['Login com JWT e perfis de cliente e admin', 'Pagamento pelo Stripe em modo de teste', 'Histórico de status de cada pedido'].map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <span className="flex size-5 items-center justify-center rounded-full bg-orange-500/20 text-orange-300">
                  <svg viewBox="0 0 24 24" className="size-3" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
                    <path d="M5 12l4 4 10-10" />
                  </svg>
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-zinc-500">Projeto de demonstração. Nenhum valor é cobrado.</p>
      </div>
      <div className="p-8 sm:p-12">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
        <p className="mt-2 text-sm text-zinc-500">{subtitle}</p>
        <div className="mt-8">{children}</div>
      </div>
    </div>
  )
}

function useRedirectAfterAuth() {
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from
  return (isAdmin: boolean) => navigate(from ?? (isAdmin ? '/admin/orders' : '/'), { replace: true })
}

export function LoginPage() {
  const { login } = useAuth()
  const redirect = useRedirectAfterAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const user = await login(email, password)
      redirect(user.role === 'ADMIN')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Não foi possível entrar.')
    } finally {
      setLoading(false)
    }
  }

  const fillDemo = (kind: 'cliente' | 'admin') => {
    setEmail(`${kind}@orderhub.dev`)
    setPassword(`${kind}123`)
  }

  return (
    <AuthCard
      title="Entrar"
      subtitle={
        <>
          Não tem conta?{' '}
          <Link to="/register" className="font-semibold text-orange-600 hover:text-orange-500">
            Cadastre-se
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-5">
        <Field label="E-mail">
          <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
        </Field>
        <Field label="Senha">
          <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
        </Field>
        {error && (
          <p className="rounded-xl bg-rose-50 px-3 py-2.5 text-sm text-rose-700" role="alert">
            {error}
          </p>
        )}
        <Button type="submit" className="w-full" loading={loading}>
          Entrar
        </Button>
      </form>
      <div className="mt-6 rounded-2xl border border-dashed border-zinc-300 p-4 text-sm">
        <p className="font-medium text-zinc-700">Contas de demonstração</p>
        <p className="mt-0.5 text-xs text-zinc-500">Clique para preencher o e-mail e a senha.</p>
        <div className="mt-3 flex gap-2">
          <Button variant="secondary" className="flex-1" onClick={() => fillDemo('cliente')}>
            Cliente
          </Button>
          <Button variant="secondary" className="flex-1" onClick={() => fillDemo('admin')}>
            Admin
          </Button>
        </div>
      </div>
    </AuthCard>
  )
}

export function RegisterPage() {
  const { register } = useAuth()
  const redirect = useRedirectAfterAuth()
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setLoading(true)
    setError(null)
    setErrors({})
    try {
      await register(form.name, form.email, form.password)
      redirect(false)
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fieldErrors)
        setError(err.message)
      } else {
        setError('Não foi possível criar a conta.')
      }
    } finally {
      setLoading(false)
    }
  }

  const set = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement>) =>
    setForm((current) => ({ ...current, [key]: event.target.value }))

  return (
    <AuthCard
      title="Criar conta"
      subtitle={
        <>
          Já tem conta?{' '}
          <Link to="/login" className="font-semibold text-orange-600 hover:text-orange-500">
            Entrar
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-5" noValidate>
        <Field label="Nome" error={errors.name}>
          <input required value={form.name} onChange={set('name')} className={inputClass} autoComplete="name" />
        </Field>
        <Field label="E-mail" error={errors.email}>
          <input type="email" required value={form.email} onChange={set('email')} className={inputClass} autoComplete="email" />
        </Field>
        <Field label="Senha (mínimo de 8 caracteres)" error={errors.password}>
          <input type="password" required value={form.password} onChange={set('password')} className={inputClass} autoComplete="new-password" />
        </Field>
        {error && Object.keys(errors).length === 0 && (
          <p className="rounded-xl bg-rose-50 px-3 py-2.5 text-sm text-rose-700" role="alert">
            {error}
          </p>
        )}
        <Button type="submit" className="w-full" loading={loading}>
          Criar conta
        </Button>
      </form>
    </AuthCard>
  )
}
