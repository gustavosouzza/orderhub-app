import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext'
import { ApiError } from '../lib/api'
import { usePageTitle } from '../lib/usePageTitle'
import { Icon } from '../components/Icon'
import { Button, Field, inputClass } from '../components/ui'

function AuthCard({ title, subtitle, children }: { title: string; subtitle: ReactNode; children: ReactNode }) {
  return (
    <div className="card mx-auto grid max-w-md overflow-hidden lg:max-w-5xl lg:grid-cols-2">
      <div className="hidden flex-col bg-brand text-white lg:flex">
        <img src="/produtos/x-burger.jpg" alt="" className="min-h-0 w-full flex-1 object-cover" />
        <div className="p-10">
          <h2 className="title-display text-4xl leading-tight">Do pedido à entrega, sem perder nenhuma etapa.</h2>
          <ul className="mt-5 space-y-2.5 text-sm">
            {['Peça em poucos cliques', 'Pague com segurança', 'Acompanhe até a entrega'].map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <Icon name="check" className="size-4 text-mustard" strokeWidth={3} />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="p-6 sm:p-12">
        <h1 className="title-display text-3xl sm:text-4xl">{title}</h1>
        <p className="mt-2 text-sm text-muted">{subtitle}</p>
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
  usePageTitle('Entrar')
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
          <Link to="/register" className="font-semibold text-brand hover:text-brand-strong">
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
          <p className="rounded-xl bg-danger-soft px-3 py-2.5 text-sm text-danger" role="alert">
            {error}
          </p>
        )}
        <Button type="submit" className="w-full" loading={loading}>
          Entrar
        </Button>
      </form>
      <div className="mt-6 rounded-xl border border-dashed border-line-strong p-4 text-sm">
        <p className="font-medium text-ink">Contas de demonstração</p>
        <p className="mt-0.5 text-xs text-muted">Clique para preencher o e-mail e a senha.</p>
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
  usePageTitle('Criar conta')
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
          <Link to="/login" className="font-semibold text-brand hover:text-brand-strong">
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
          <p className="rounded-xl bg-danger-soft px-3 py-2.5 text-sm text-danger" role="alert">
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
