import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext'
import { ApiError } from '../lib/api'
import { Button, Field, inputClass } from '../components/ui'

function AuthCard({ title, subtitle, children }: { title: string; subtitle: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl bg-stone-900 shadow-xl shadow-black/30 ring-1 ring-stone-800 lg:grid-cols-2">
      <div className="relative hidden min-h-[560px] overflow-hidden bg-black p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <img src="/produtos/x-burger.jpg" alt="" className="absolute inset-0 size-full object-cover" aria-hidden="true" />
        <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-950/85 to-stone-950/20" aria-hidden="true" />
        <p className="relative font-display text-xl uppercase tracking-wide">
          Order<span className="text-orange-400">Hub</span>
        </p>
        <div className="relative">
          <h2 className="title-display text-5xl leading-[0.95]">Do pedido à entrega, sem perder nenhuma etapa.</h2>
          <ul className="mt-6 space-y-3 text-sm text-stone-300">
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
        <p className="relative mt-8 text-xs text-stone-400">Projeto de demonstração. Nenhum valor é cobrado.</p>
      </div>
      <div className="p-8 sm:p-12">
        <h1 className="title-display text-4xl sm:text-5xl">{title}</h1>
        <p className="mt-2 text-sm text-stone-400">{subtitle}</p>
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
          <Link to="/register" className="font-semibold text-orange-400 hover:text-orange-500">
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
          <p className="rounded-xl bg-rose-500/10 px-3 py-2.5 text-sm text-rose-300" role="alert">
            {error}
          </p>
        )}
        <Button type="submit" className="w-full" loading={loading}>
          Entrar
        </Button>
      </form>
      <div className="mt-6 rounded-2xl border border-dashed border-stone-700 p-4 text-sm">
        <p className="font-medium text-stone-300">Contas de demonstração</p>
        <p className="mt-0.5 text-xs text-stone-400">Clique para preencher o e-mail e a senha.</p>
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
          <Link to="/login" className="font-semibold text-orange-400 hover:text-orange-500">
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
          <p className="rounded-xl bg-rose-500/10 px-3 py-2.5 text-sm text-rose-300" role="alert">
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
