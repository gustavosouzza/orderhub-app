import { STATUS_LABEL, describeActor, formatDateTime } from '../lib/format'
import type { StatusChange } from '../lib/types'

export function OrderTimeline({ history }: { history: StatusChange[] }) {
  return (
    <ol className="space-y-5">
      {history.map((change, index) => {
        const last = index === history.length - 1
        return (
          <li key={`${change.to}-${change.changedAt}`} className="relative flex gap-3">
            {!last && <span className="absolute left-[7px] top-5 h-full w-px bg-stone-800" aria-hidden="true" />}
            <span className={`relative mt-1 size-[15px] shrink-0 rounded-full border-2 ${last ? 'border-orange-400 bg-orange-400' : 'border-stone-700 bg-stone-900'}`} />
            <div>
              <p className={`text-sm font-semibold ${last ? 'text-stone-50' : 'text-stone-300'}`}>{STATUS_LABEL[change.to]}</p>
              <p className="text-xs text-stone-400">
                {formatDateTime(change.changedAt)} · por {describeActor(change.changedBy)}
              </p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
