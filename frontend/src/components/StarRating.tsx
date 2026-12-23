import { useId, useState } from 'react'
import { RATING_LABEL } from '../../../../orderhub-avaliacao/avaliacao/etapas/05-estrelas/frontend/src/lib/format.ts'

const STAR_PATH =
  'M12 2.8l2.8 5.7 6.3.9-4.55 4.43 1.07 6.27L12 17.13l-5.62 2.97 1.07-6.27L2.9 9.4l6.3-.9L12 2.8Z'

function Star({ fill, className }: { fill: number; className: string }) {
  const id = useId()
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={id}>
          <stop offset={`${fill * 100}%`} stopColor="#f59e0b" />
          <stop offset={`${fill * 100}%`} stopColor="#e4e4e7" />
        </linearGradient>
      </defs>
      <path d={STAR_PATH} fill={`url(#${id})`} strokeLinejoin="round" />
    </svg>
  )
}

/** Mostra uma nota de 0 a 5, aceitando frações (ex.: média 4,3). */
export function Stars({ value, size = 'size-4' }: { value: number; size?: string }) {
  const label = `Nota ${value.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} de 5`
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={label}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star key={star} fill={Math.min(Math.max(value - star + 1, 0), 1)} className={size} />
      ))}
    </span>
  )
}

/**
 * Escolha da nota com cinco estrelas. Por baixo são botões de rádio de verdade,
 * então funciona com teclado (setas) e leitor de tela.
 */
export function StarInput({
  value,
  onChange,
  name = 'rating',
}: {
  value: number
  onChange: (value: number) => void
  name?: string
}) {
  const [hover, setHover] = useState(0)
  const shown = hover || value
  return (
    <div className="flex flex-wrap items-center gap-3">
      <fieldset className="flex gap-1" onMouseLeave={() => setHover(0)}>
        <legend className="sr-only">Sua nota</legend>
        {[1, 2, 3, 4, 5].map((star) => (
          <label
            key={star}
            className="cursor-pointer rounded-lg p-0.5 transition hover:scale-110 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-orange-500"
            onMouseEnter={() => setHover(star)}
          >
            <input
              type="radio"
              name={name}
              value={star}
              checked={value === star}
              onChange={() => onChange(star)}
              className="sr-only"
              aria-label={`${star} ${star === 1 ? 'estrela' : 'estrelas'}: ${RATING_LABEL[star]}`}
            />
            <Star fill={star <= shown ? 1 : 0} className="size-9" />
          </label>
        ))}
      </fieldset>
      <span className="min-w-20 text-sm font-medium text-zinc-600" aria-live="polite">
        {shown ? RATING_LABEL[shown] : 'Toque nas estrelas'}
      </span>
    </div>
  )
}
