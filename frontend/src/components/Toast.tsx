import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'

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

const STYLES: Record<ToastKind, { ring: string; icon: string; path: string }> = {
  success: { ring: 'ring-emerald-500/30', icon: 'bg-emerald-500/15 text-emerald-300', path: 'M5 12l4 4 10-10' },
  error: { ring: 'ring-rose-500/30', icon: 'bg-rose-500/15 text-rose-300', path: 'M6 6l12 12M18 6L6 18' },
  info: { ring: 'ring-stone-800', icon: 'bg-stone-800 text-stone-300', path: 'M12 8h.01M11 12h1v5h1' },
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
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4 sm:bottom-6 sm:items-end sm:px-6" aria-live="polite">
        {toasts.map((toast) => {
          const style = STYLES[toast.kind]
          return (
            <div
              key={toast.id}
              role="status"
              className={`toast-in pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-xl bg-stone-900 px-4 py-3 text-sm font-medium text-stone-100 shadow-lg ring-1 ${style.ring}`}
            >
              <span className={`flex size-7 shrink-0 items-center justify-center rounded-full ${style.icon}`}>
                <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d={style.path} />
                </svg>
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
