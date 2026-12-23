import { useState } from 'react'
import { Link } from 'react-router'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { api } from '../../lib/api'
import { RATING_LABEL, formatDateTime, formatPrice } from '../../lib/format'
import type { AdminReview, Page, ReviewSummary } from '../../lib/types'
import { Stars } from '../../components/StarRating'
import { EmptyState, ErrorState, LoadingState, Pagination, Skeleton } from '../../components/ui'

const RATINGS = [5, 4, 3, 2, 1]

export function AdminReviewsPage() {
  const [rating, setRating] = useState<number | null>(null)
  const [page, setPage] = useState(0)

  const summary = useQuery({
    queryKey: ['admin-reviews', 'summary'],
    queryFn: () => api<ReviewSummary>('/admin/reviews/summary', { auth: true }),
  })
  const reviews = useQuery({
    queryKey: ['admin-reviews', rating, page],
    queryFn: () => api<Page<AdminReview>>(`/admin/reviews?page=${page}&size=8${rating ? `&rating=${rating}` : ''}`, { auth: true }),
    placeholderData: keepPreviousData,
  })

  const filterBy = (next: number | null) => {
    setRating(next)
    setPage(0)
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[300px_1fr]">
      <aside className="h-fit rounded-3xl bg-black ring-1 ring-stone-800 p-6 text-white">
        <p className="text-sm font-medium text-stone-500">Nota média</p>
        {summary.data ? (
          <>
            <p className="mt-1 text-5xl font-bold tracking-tight text-orange-400">
              {summary.data.averageRating.toLocaleString('pt-BR', { minimumFractionDigits: 1 })}
            </p>
            <div className="mt-2">
              <Stars value={summary.data.averageRating} size="size-5" />
            </div>
            <p className="mt-2 text-xs text-stone-400">
              {summary.data.totalReviews} {summary.data.totalReviews === 1 ? 'avaliação' : 'avaliações'}
            </p>
            <ul className="mt-6 space-y-2" aria-label="Avaliações por nota">
              {RATINGS.map((value) => {
                const count = summary.data.countByRating[value] ?? 0
                const percent = summary.data.totalReviews ? (count / summary.data.totalReviews) * 100 : 0
                return (
                  <li key={value}>
                    <button
                      onClick={() => filterBy(rating === value ? null : value)}
                      aria-pressed={rating === value}
                      className={`flex w-full items-center gap-3 rounded-lg px-2 py-1 text-left text-xs transition ${
                        rating === value ? 'bg-white/10' : 'hover:bg-white/5'
                      }`}
                    >
                      <span className="w-3 font-semibold text-stone-600">{value}</span>
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-stone-800">
                        <span className="block h-full rounded-full bg-amber-400" style={{ width: `${percent}%` }} />
                      </span>
                      <span className="w-6 text-right text-stone-500">{count}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
            {rating && (
              <button onClick={() => filterBy(null)} className="mt-4 text-xs font-medium text-orange-400 hover:text-orange-300">
                Mostrar todas as notas
              </button>
            )}
          </>
        ) : (
          <Skeleton className="mt-2 h-12 w-24 bg-stone-800" />
        )}
      </aside>

      <section>
        {reviews.isPending ? (
          <LoadingState />
        ) : reviews.isError ? (
          <ErrorState message={reviews.error.message} onRetry={() => reviews.refetch()} />
        ) : reviews.data.content.length === 0 ? (
          <EmptyState
            icon="receipt"
            title={rating ? `Nenhuma avaliação com nota ${rating}` : 'Nenhuma avaliação ainda'}
            description="As avaliações aparecem aqui quando o cliente avalia um pedido entregue."
          />
        ) : (
          <>
            <ul className="space-y-4">
              {reviews.data.content.map((review) => (
                <li key={review.id} className="rounded-3xl bg-stone-900 p-5 ring-1 ring-stone-800">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-stone-50">{review.customerName}</p>
                      <p className="text-xs text-stone-400">{review.customerEmail}</p>
                    </div>
                    <div className="text-right text-xs text-stone-400">
                      <Link to={`/orders/${review.orderId}`} className="font-semibold text-orange-400 hover:text-orange-500">
                        Pedido #{review.orderId}
                      </Link>
                      <p>{formatPrice(review.orderTotal)}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Stars value={review.rating} />
                    <span className="text-sm font-semibold text-stone-100">{RATING_LABEL[review.rating]}</span>
                    <span className="text-xs text-stone-500">· {formatDateTime(review.createdAt)}</span>
                  </div>
                  {review.comment ? (
                    <p className="mt-3 text-sm text-stone-300">“{review.comment}”</p>
                  ) : (
                    <p className="mt-3 text-sm italic text-stone-500">Sem comentário</p>
                  )}
                </li>
              ))}
            </ul>
            <Pagination page={page} totalPages={reviews.data.totalPages} onChange={setPage} />
          </>
        )}
      </section>
    </div>
  )
}
