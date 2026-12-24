import { Icon } from './Icon'

/** Seletor de quantidade. Com min 0, diminuir a partir de 1 pede a remoção do item. */
export function QuantityStepper({
  name,
  value,
  min = 1,
  max,
  onChange,
}: {
  name: string
  value: number
  min?: number
  max: number
  onChange: (value: number) => void
}) {
  const buttonClass =
    'flex size-11 items-center justify-center rounded-control text-brand-strong transition hover:bg-brand/10 disabled:cursor-not-allowed disabled:opacity-35 sm:size-9'
  return (
    <div className="flex items-center rounded-control bg-brand-soft">
      <button type="button" className={buttonClass} onClick={() => onChange(value - 1)} disabled={value <= min} aria-label={`Diminuir ${name}`}>
        <Icon name="minus" className="size-4" strokeWidth={2.5} />
      </button>
      <span className="w-7 text-center text-sm font-bold text-brand-strong" aria-label={`Quantidade de ${name}`}>
        {value}
      </span>
      <button type="button" className={buttonClass} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={`Aumentar ${name}`}>
        <Icon name="plus" className="size-4" strokeWidth={2.5} />
      </button>
    </div>
  )
}
