import { useId, useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import { RATING_LABEL, formatDateTime } from '../lib/format'
import type { Review } from '../../../../orderhub-avaliacao/avaliacao/etapas/06-tela-pedido/frontend/src/lib/types.ts'
import { useToast } from './Toast'
import { StarInput, Stars } from './StarRating'
import { Button, ErrorState, Skeleton, inputClass } from './ui'

const MAX_COMMENT = 500

/**
 * Avaliação de um pedido entregue. O dono do pedido vê o formulário até avaliar;
 * depois (ou para o admin) aparece a avaliação já enviada.
 */
export function OrderReviewCard({ orderId, isOwner }: { orderId: number; isOwner: boolean }) {
  const queryClient = useQueryClient()
  const { notify } = useToast()
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const commentId = useId()

  const review = useQuery({
    queryKey: ['review', orderId],
    // A API devolve 204 quando o pedido ainda não foi avaliado.
    queryFn: async () => (await api<Review | undefined>(`/orders/${orderId}/review`, { auth: true })) ?? null,
  })

  const send = useMutation({
    mutationFn: () =>
      api<Review>(`/orders/${orderId}/review`, {
        method: 'POST',
        auth: true,
        body: { rating, comment: comment.trim() || null },
      }),
    onSuccess: (saved) => {
      queryClient.setQueryData(['review', orderId], saved)
      queryClient.invalidateQueries({ queryKey: ['admin-reviews'] })
      notify('Obrigado pela avaliação!')
    },
  })

  if (review.isPending) {
    return (
      <section className="rounded-3xl bg-white p-6 ring-1 ring-zinc-200/70" aria-label="Carregando avaliação">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="mt-4 h-9 w-56" />
      </section>
    )
  }
  if (review.isError) return <ErrorState message={review.error.message} onRetry={() => review.refetch()} />

  if (review.data) {
    const data = review.data
    return (
      <section className="rounded-3xl bg-white p-6 ring-1 ring-zinc-200/70">
        <h2 className="font-semibold">{isOwner ? 'Sua avaliação' : 'Avaliação do cliente'}</h2>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Stars value={data.rating} size="size-6" />
          <span className="text-sm font-semibold text-zinc-800">{RATING_LABEL[data.rating]}</span>
          <span className="text-xs text-zinc-400">em {formatDateTime(data.createdAt)}</span>
        </div>
        {data.comment && (
          <blockquote className="mt-4 rounded-2xl bg-zinc-50 px-4 py-3 text-sm text-zinc-700">“{data.comment}”</blockquote>
        )}
      </section>
    )
  }

  if (!isOwner) {
    return (
      <section className="rounded-3xl bg-white p-6 text-sm text-zinc-500 ring-1 ring-zinc-200/70">
        O cliente ainda não avaliou este pedido.
      </section>
    )
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (rating > 0) send.mutate()
  }

  return (
    <form onSubmit={submit} className="rounded-3xl bg-gradient-to-br from-orange-50 to-amber-50 p-6 ring-1 ring-orange-200/70">
      <h2 className="text-lg font-semibold text-zinc-900">Como foi o seu pedido?</h2>
      <p className="mt-1 text-sm text-zinc-600">Sua nota ajuda a lanchonete a melhorar. Leva 10 segundos.</p>
      <div className="mt-4">
        <StarInput value={rating} onChange={setRating} name={`rating-${orderId}`} />
      </div>
      <div className="mt-4">
        <label htmlFor={commentId} className="mb-1.5 block text-sm font-medium text-zinc-700">
          Comentário (opcional)
        </label>
        <textarea
          id={commentId}
          value={comment}
          onChange={(event) => setComment(event.target.value.slice(0, MAX_COMMENT))}
          rows={3}
          placeholder="Conte o que achou do lanche e da entrega"
          className={`${inputClass} resize-none`}
        />
        <span className="mt-1 block text-right text-xs text-zinc-400">
          {comment.length}/{MAX_COMMENT}
        </span>
      </div>
      {send.isError && <p className="mb-3 text-sm text-rose-700">{send.error.message}</p>}
      <Button type="submit" disabled={rating === 0} loading={send.isPending}>
        Enviar avaliação
      </Button>
    </form>
  )
}
