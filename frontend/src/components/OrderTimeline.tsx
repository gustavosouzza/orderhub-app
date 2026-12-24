import { STATUS_LABEL, describeActor, formatDateTime } from '../lib/format'
import type { StatusChange } from '../lib/types'

export function OrderTimeline({ history, viewerEmail }: { history: StatusChange[]; viewerEmail?: string }) {
  return (
    <ol className="space-y-5">
      {history.map((change, index) => {
        const last = index === history.length - 1
        return (
          <li key={`${change.to}-${change.changedAt}`} className="relative flex gap-3">
            {!last && <span className="absolute left-[7px] top-5 h-full w-px bg-line-strong" aria-hidden="true" />}
            <span className={`relative mt-1 size-[15px] shrink-0 rounded-full border-2 ${last ? 'border-brand bg-brand' : 'border-line-strong bg-surface'}`} />
            <div>
              <p className={`text-sm font-semibold ${last ? 'text-ink' : 'text-muted'}`}>{STATUS_LABEL[change.to]}</p>
              <p className="text-xs text-muted">
                {formatDateTime(change.changedAt)} · por {describeActor(change.changedBy, viewerEmail)}
              </p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
