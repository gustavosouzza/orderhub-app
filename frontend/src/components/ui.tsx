import { useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router'
import { STATUS_LABEL, STATUS_STYLE } from '../lib/format'
import type { OrderStatus } from '../lib/types'
import { Icon } from './Icon'

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost'

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-brand text-white hover:bg-brand-strong disabled:opacity-50',
  secondary: 'bg-surface text-ink ring-1 ring-inset ring-line-strong hover:bg-sunken disabled:opacity-50',
  danger: 'bg-surface text-danger ring-1 ring-inset ring-danger/30 hover:bg-danger-soft disabled:opacity-50',
  ghost: 'text-muted hover:bg-sunken hover:text-ink disabled:opacity-50',
}

const buttonClass = (variant: Variant, className: string) =>
  `inline-flex items-center justify-center gap-2 rounded-control px-4 py-2.5 text-sm font-semibold transition active:scale-[0.98] disabled:cursor-not-allowed ${VARIANTS[variant]} ${className}`

/** Link com aparência de botão, para navegar. Para executar ações, use Button. */
export function ButtonLink({ variant = 'primary', className = '', ...props }: LinkProps & { variant?: Variant; className?: string }) {
  return <Link {...props} className={buttonClass(variant, `min-h-11 ${className}`)} />
}

export function Button({
  variant = 'primary',
  className = '',
  loading = false,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; loading?: boolean }) {
  return (
    <button
      {...props}
      disabled={props.disabled || loading}
      className={buttonClass(variant, className)}
    >
      {loading && <Spinner className="size-4" />}
      {children}
    </button>
  )
}

export function Spinner({ className = 'size-6' }: { className?: string }) {
  return (
    <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.25" strokeWidth="4" />
      <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    </svg>
  )
}

export function LoadingState({ label = 'Carregando...' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20 text-muted" role="status">
      <Spinner />
      <p className="text-sm">{label}</p>
    </div>
  )
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-sunken ${className}`} />
}

/** Depois de alguns segundos de espera, explica a demora em vez de deixar o esqueleto sozinho. */
function SlowNotice() {
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 4000)
    return () => clearTimeout(timer)
  }, [])
  if (!slow) return null
  return <p className="mb-4 text-center text-sm text-muted">Ainda carregando. Se a loja estava parada, a primeira abertura pode levar até 1 minuto.</p>
}

/** Espaço reservado para listas e tabelas enquanto os dados chegam. */
export function ListSkeleton({ label, rows = 5 }: { label: string; rows?: number }) {
  return (
    <div role="status" aria-label={label}>
      <SlowNotice />
      <div className="card divide-y divide-line overflow-hidden">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex items-center gap-4 p-4 sm:p-5">
            <Skeleton className="size-11 shrink-0 rounded-xl" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-44 max-w-full" />
            </div>
            <Skeleton className="h-4 w-20" />
          </div>
        ))}
      </div>
    </div>
  )
}

export function OrderDetailSkeleton() {
  return (
    <div role="status" aria-label="Carregando o pedido">
      <SlowNotice />
      <Skeleton className="mt-12 h-9 w-48" />
      <Skeleton className="my-6 h-32 rounded-card" />
      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <Skeleton className="h-72 rounded-card" />
        <Skeleton className="h-48 rounded-card" />
      </div>
    </div>
  )
}

export function ProductGridSkeleton() {
  return (
    <div role="status" aria-label="Carregando o cardápio">
      <SlowNotice />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="card flex overflow-hidden sm:block">
            <Skeleton className="min-h-32 w-32 shrink-0 rounded-none sm:aspect-[4/3] sm:w-auto" />
            <div className="flex-1 space-y-3 p-4">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-full" />
              <div className="flex items-center justify-between pt-2">
                <Skeleton className="h-5 w-20" />
                <Skeleton className="h-9 w-24 rounded-xl" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="rounded-xl border border-danger/30 bg-danger-soft p-6 text-center" role="alert">
      <p className="text-sm font-medium text-danger">{message}</p>
      {onRetry && (
        <Button variant="secondary" className="mt-4" onClick={onRetry}>
          Tentar de novo
        </Button>
      )}
    </div>
  )
}

export function EmptyState({ title, description, action, icon = 'bag' }: { title: string; description: string; action?: ReactNode; icon?: 'bag' | 'receipt' | 'search' }) {
  return (
    <div className="rounded-card border border-dashed border-line-strong bg-surface px-6 py-16 text-center">
      <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-xl bg-brand-soft text-brand">
        <Icon name={icon} className="size-7" />
      </div>
      <h2 className="title-display text-2xl">{title}</h2>
      <p className="mt-1 text-sm text-muted">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}

export function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${STATUS_STYLE[status]}`}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {STATUS_LABEL[status]}
    </span>
  )
}

export function PageHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="title-display text-3xl sm:text-4xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      {action}
    </div>
  )
}

export function Pagination({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (page: number) => void }) {
  if (totalPages <= 1) return null
  return (
    <nav className="mt-8 flex items-center justify-center gap-3" aria-label="Paginação">
      <Button variant="secondary" disabled={page === 0} onClick={() => onChange(page - 1)}>
        Anterior
      </Button>
      <span className="text-sm text-muted">
        Página {page + 1} de {totalPages}
      </span>
      <Button variant="secondary" disabled={page + 1 >= totalPages} onClick={() => onChange(page + 1)}>
        Próxima
      </Button>
    </nav>
  )
}

export function Field({
  label,
  error,
  children,
}: {
  label: string
  error?: string
  children: ReactNode
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-ink">{label}</span>
      {children}
      {error && <span className="mt-1 block text-xs text-danger">{error}</span>}
    </label>
  )
}

export const inputClass =
  'block w-full rounded-control border-0 bg-surface px-3.5 py-2.5 text-base text-ink ring-1 ring-inset ring-line-strong placeholder:text-muted focus:ring-2 focus:ring-inset focus:ring-brand outline-none transition sm:text-sm'
