import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'
import { Icon, type IconName } from './Icon'

type ToastKind = 'success' | 'error' | 'info'

interface Toast {
  id: number
  kind: ToastKind
  message: string
}

interface ToastContextValue {
  notify: (message: string, kind?: ToastKind) => void
}

const ToastContext = createContext<ToastContextValue>({ notify: () => {} })

const STYLES: Record<ToastKind, { ring: string; icon: string; name: IconName }> = {
  success: { ring: 'ring-success/30', icon: 'bg-success-soft text-success', name: 'check' },
  error: { ring: 'ring-danger/30', icon: 'bg-danger-soft text-danger', name: 'close' },
  info: { ring: 'ring-line', icon: 'bg-sunken text-ink', name: 'info' },
}

/** Avisos curtos no canto da tela para dar retorno das ações (adicionar ao carrinho, cancelar etc.). */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const nextId = useRef(0)

  const notify = useCallback((message: string, kind: ToastKind = 'success') => {
    const id = ++nextId.current
    setToasts((current) => [...current.slice(-2), { id, kind, message }])
    setTimeout(() => setToasts((current) => current.filter((toast) => toast.id !== id)), 3200)
  }, [])

  const value = useMemo(() => ({ notify }), [notify])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-36 z-50 md:bottom-6 flex flex-col items-center gap-2 px-4 sm:items-end sm:px-6" aria-live="polite">
        {toasts.map((toast) => {
          const style = STYLES[toast.kind]
          return (
            <div
              key={toast.id}
              role="status"
              className={`toast-in pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-xl bg-surface px-4 py-3 text-sm font-medium text-ink shadow-lg ring-1 ${style.ring}`}
            >
              <span className={`flex size-7 shrink-0 items-center justify-center rounded-full ${style.icon}`}>
                <Icon name={style.name} className="size-4" strokeWidth={2.5} />
              </span>
              {toast.message}
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  return useContext(ToastContext)
}
