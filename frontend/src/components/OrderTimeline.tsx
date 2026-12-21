import { STATUS_LABEL, describeActor, formatDateTime } from '../lib/format'
import type { StatusChange } from '../lib/types'

export function OrderTimeline({ history }: { history: StatusChange[] }) {
  return (
    <ol className="space-y-5">
      {history.map((change, index) => {
        const last = index === history.length - 1
        return (
          <li key={`${change.to}-${change.changedAt}`} className="relative flex gap-3">
            {!last && <span className="absolute left-[7px] top-5 h-full w-px bg-zinc-200" aria-hidden="true" />}
            <span className={`relative mt-1 size-[15px] shrink-0 rounded-full border-2 ${last ? 'border-orange-600 bg-orange-600' : 'border-zinc-300 bg-white'}`} />
            <div>
              <p className={`text-sm font-semibold ${last ? 'text-zinc-900' : 'text-zinc-700'}`}>{STATUS_LABEL[change.to]}</p>
              <p className="text-xs text-zinc-500">
                {formatDateTime(change.changedAt)} · por {describeActor(change.changedBy)}
              </p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
