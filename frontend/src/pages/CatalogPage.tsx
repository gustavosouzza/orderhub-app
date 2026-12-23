import { useEffect, useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router'
import { api } from '../lib/api'
import { formatPrice } from '../lib/format'
import type { Category, Page, Product } from '../lib/types'
import { useCart } from '../cart/CartContext'
import { FoodArt } from '../components/FoodArt'
import { useToast } from '../components/Toast'
import { EmptyState, ErrorState, Pagination, ProductGridSkeleton, inputClass } from '../components/ui'

const SORTS = [
  { value: 'name,asc', label: 'Nome (A-Z)' },
  { value: 'price,asc', label: 'Menor preço' },
  { value: 'price,desc', label: 'Maior preço' },
]

const HIGHLIGHTS = [
  { title: 'Pagamento via Stripe', text: 'Checkout em modo de teste', path: 'M3 7h18v10H3zM3 11h18' },
  { title: 'Pedido acompanhado', text: 'Do pagamento até a entrega', path: 'M4 12h4l3-7 4 14 3-7h2' },
  { title: 'Estoque garantido', text: 'Conferido no servidor a cada pedido', path: 'M5 12l4 4 10-10' },
]

export function CatalogPage() {
  const [params, setParams] = useSearchParams()
  const category = params.get('category') ?? ''
  const sort = params.get('sort') ?? 'name,asc'
  const page = Number(params.get('page') ?? 0)
  const q = params.get('q') ?? ''
  const [search, setSearch] = useState(q)

  const update = (changes: Record<string, string>) => {
    const next = new URLSearchParams(params)
    Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)))
    if (!('page' in changes)) next.delete('page')
    setParams(next, { replace: true })
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      if (search !== q) update({ q: search })
    }, 300)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search])

  const categories = useQuery({ queryKey: ['categories'], queryFn: () => api<Category[]>('/categories') })
  const products = useQuery({
    queryKey: ['products', { category, q, sort, page }],
    queryFn: () => {
      const query = new URLSearchParams({ page: String(page), size: '8', sort })
      if (category) query.set('category', category)
      if (q) query.set('q', q)
      return api<Page<Product>>(`/products?${query}`)
    },
    placeholderData: keepPreviousData,
  })

  return (
    <div>
      <section className="relative mb-12 overflow-hidden rounded-[2rem] bg-black ring-1 ring-stone-800">
        <img
          src="/produtos/x-bacon.jpg"
          alt=""
          className="absolute inset-0 size-full object-cover object-[70%_center] sm:object-center"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-stone-950 via-stone-950/80 to-stone-950/10 sm:bg-gradient-to-r sm:from-stone-950 sm:via-stone-950/75 sm:to-transparent"
          aria-hidden="true"
        />
        <div className="relative flex min-h-[460px] flex-col justify-end px-6 pb-8 pt-40 sm:min-h-[440px] sm:justify-center sm:px-12 sm:py-14">
          <span className="w-fit rounded-full px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-orange-400 ring-1 ring-orange-400">
            Hamburgueria · delivery
          </span>
          <h1 className="title-display mt-5 text-6xl leading-[0.92] sm:text-8xl">
            Fome de
            <br />
            <span className="text-orange-400">verdade.</span>
          </h1>
          <p className="mt-5 max-w-md text-base text-stone-300 sm:text-lg">
            Hambúrguer artesanal, porções e sobremesas. Peça, pague e acompanhe até chegar na sua porta.
          </p>
          <ul className="mt-7 hidden flex-wrap gap-2 sm:flex">
            {HIGHLIGHTS.map((item) => (
              <li
                key={item.title}
                className="flex items-center gap-2 rounded-full bg-stone-950/70 px-3 py-1.5 text-xs font-medium text-stone-300 ring-1 ring-white/10 backdrop-blur"
                title={item.text}
              >
                <svg viewBox="0 0 24 24" className="size-3.5 text-orange-400" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d={item.path} />
                </svg>
                {item.title}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h2 className="title-display text-4xl sm:text-5xl">Cardápio</h2>
          <p className="mt-1 text-sm text-stone-400">
            {products.data ? `${products.data.totalElements} ${products.data.totalElements === 1 ? 'item' : 'itens'}` : 'Carregando...'}
          </p>
        </div>
        <select
          value={sort}
          onChange={(event) => update({ sort: event.target.value })}
          className={`${inputClass} w-40 sm:w-48`}
          aria-label="Ordenar por"
        >
          {SORTS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <div className="sticky top-16 z-20 -mx-4 mb-6 flex flex-col gap-3 bg-stone-950/90 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:flex-row lg:items-center">
        <div className="relative lg:w-80">
          <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-stone-500" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14Zm5-2 4 4" />
          </svg>
          <input
            type="search"
            placeholder="Buscar no cardápio..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className={`${inputClass} pl-10`}
            aria-label="Buscar no cardápio"
          />
        </div>
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 lg:pb-0">
          <CategoryChip active={!category} onClick={() => update({ category: '' })}>
            Todos
          </CategoryChip>
          {categories.data?.map((item) => (
            <CategoryChip key={item.id} active={category === String(item.id)} onClick={() => update({ category: String(item.id) })}>
              {item.name}
            </CategoryChip>
          ))}
        </div>
      </div>

      {products.isPending ? (
        <ProductGridSkeleton />
      ) : products.isError ? (
        <ErrorState message={products.error.message} onRetry={() => products.refetch()} />
      ) : products.data.content.length === 0 ? (
        <EmptyState icon="search" title="Nada encontrado no cardápio" description="Tente outra busca ou outra categoria." />
      ) : (
        <>
          <div className={`grid grid-cols-1 gap-3 transition-opacity sm:gap-5 sm:grid-cols-2 lg:grid-cols-4 ${products.isPlaceholderData ? 'opacity-60' : ''}`}>
            {products.data.content.map((product, index) => (
              <ProductCard key={product.id} product={product} index={index} />
            ))}
          </div>
          <Pagination page={page} totalPages={products.data.totalPages} onChange={(next) => update({ page: String(next) })} />
        </>
      )}
    </div>
  )
}

function CategoryChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: string }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${
        active ? 'bg-stone-50 text-stone-950' : 'text-stone-300 ring-1 ring-inset ring-stone-700 hover:bg-stone-900 hover:ring-stone-500'
      }`}
    >
      {children}
    </button>
  )
}

function ProductCard({ product, index }: { product: Product; index: number }) {
  const { add, items, setQuantity, remove } = useCart()
  const { notify } = useToast()
  const inCart = items.find((item) => item.productId === product.id)?.quantity ?? 0
  const soldOut = product.stock === 0
  const lowStock = !soldOut && product.stock <= 5

  return (
    <article
      className="fade-up group flex overflow-hidden rounded-2xl bg-stone-900 ring-1 ring-stone-800 transition duration-200 hover:-translate-y-0.5 hover:ring-stone-700 hover:shadow-xl hover:shadow-black/40 sm:flex-col sm:rounded-3xl"
      style={{ animationDelay: `${index * 40}ms` }}
    >
      <div className="relative w-32 shrink-0 overflow-hidden sm:w-auto">
        <FoodArt
          name={product.name}
          category={product.category.name}
          imageUrl={product.imageUrl}
          className={`h-full min-h-32 w-full transition sm:aspect-[4/3] sm:h-auto duration-300 group-hover:scale-[1.03] ${soldOut ? 'grayscale' : ''}`}
        />
        <span className="absolute left-3 top-3 hidden rounded-full bg-stone-950/80 px-2.5 py-1 text-[11px] font-semibold text-stone-200 backdrop-blur sm:inline">
          {product.category.name}
        </span>
        {(soldOut || lowStock) && (
          <span
            className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-bold shadow-sm ${
              soldOut ? 'bg-stone-950/80 text-stone-100' : 'bg-amber-400 text-amber-950'
            }`}
          >
            {soldOut ? 'Esgotado' : `Últimas ${product.stock}`}
          </span>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-3.5 sm:p-4">
        <h3 className="font-semibold leading-snug text-stone-50">{product.name}</h3>
        <p className="mt-1 line-clamp-2 flex-1 text-[13px] leading-snug text-stone-400 sm:text-sm sm:leading-relaxed">{product.description}</p>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 sm:mt-4 sm:gap-3">
          <p className="font-display text-xl tracking-wide text-orange-300 sm:text-2xl">{formatPrice(product.price)}</p>
          {inCart > 0 ? (
            <div className="flex items-center rounded-xl bg-orange-500/10 ring-1 ring-orange-500/30">
              <button
                className="flex size-9 items-center justify-center rounded-xl text-lg font-semibold text-orange-300 hover:bg-orange-300/15"
                onClick={() => (inCart === 1 ? remove(product.id) : setQuantity(product.id, inCart - 1))}
                aria-label={`Diminuir ${product.name}`}
              >
                −
              </button>
              <span className="w-7 text-center text-sm font-bold text-orange-200" aria-label={`Quantidade de ${product.name}`}>
                {inCart}
              </span>
              <button
                className="flex size-9 items-center justify-center rounded-xl text-lg font-semibold text-orange-300 hover:bg-orange-300/15 disabled:text-orange-300"
                onClick={() => setQuantity(product.id, inCart + 1)}
                disabled={inCart >= product.stock}
                aria-label={`Aumentar ${product.name}`}
              >
                +
              </button>
            </div>
          ) : (
            <button
              disabled={soldOut}
              onClick={() => {
                add(product)
                notify(`${product.name} foi para o carrinho`)
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-orange-400 px-3 py-1.5 text-xs font-semibold sm:px-3.5 sm:py-2 sm:text-sm text-stone-950 shadow-sm shadow-orange-500/20 transition hover:bg-orange-300 active:scale-[0.97] disabled:bg-stone-800 disabled:text-stone-400 disabled:shadow-none"
            >
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                <path d="M12 5v14M5 12h14" />
              </svg>
              {soldOut ? 'Esgotado' : 'Adicionar'}
            </button>
          )}
        </div>
      </div>
    </article>
  )
}
