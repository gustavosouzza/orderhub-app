import { useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import { Icon } from './Icon'
import { Button } from './ui'

/**
 * Janela sobre a página, montada só enquanto está aberta. O <dialog> nativo prende o foco
 * e o devolve a quem abriu. Clicar fora não fecha, para não perder o que foi digitado.
 */
export function Modal({
  title,
  onClose,
  busy = false,
  size = 'max-w-2xl',
  children,
}: {
  title: string
  onClose: () => void
  /** Impede fechar enquanto uma ação está em andamento. */
  busy?: boolean
  size?: string
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus()
    return () => dialog.close()
  }, [])

  const dismiss = () => {
    if (!busy) onClose()
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return
        event.preventDefault()
        dismiss()
      }}
      onCancel={(event) => {
        event.preventDefault()
        dismiss()
      }}
      className={`m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] ${size} overflow-y-auto rounded-card bg-surface p-5 text-ink shadow-2xl backdrop:bg-ink/50 sm:p-7`}
    >
      <div className="mb-5 flex items-start justify-between gap-4">
        <h2 id={titleId} className="title-display text-2xl">
          {title}
        </h2>
        <button
          type="button"
          onClick={dismiss}
          disabled={busy}
          aria-label="Fechar"
          className="-mr-2 -mt-1.5 flex size-11 shrink-0 items-center justify-center rounded-control text-muted hover:bg-sunken hover:text-ink disabled:opacity-50"
        >
          <Icon name="close" strokeWidth={2} />
        </button>
      </div>
      {children}
    </dialog>
  )
}

/** Pergunta antes de uma ação difícil de desfazer. O foco começa na opção segura. */
export function ConfirmDialog({
  title,
  confirmLabel,
  loading,
  onConfirm,
  onClose,
  children,
}: {
  title: string
  confirmLabel: string
  loading: boolean
  onConfirm: () => void
  onClose: () => void
  children: ReactNode
}) {
  return (
    <Modal title={title} onClose={onClose} busy={loading} size="max-w-md">
      <p className="text-sm text-muted">{children}</p>
      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="secondary" className="min-h-11" onClick={onClose} disabled={loading} data-autofocus>
          Voltar
        </Button>
        <Button variant="danger" className="min-h-11" onClick={onConfirm} loading={loading}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  )
}
