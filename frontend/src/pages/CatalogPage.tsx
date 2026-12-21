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
      <section className="relative mb-10 overflow-hidden rounded-3xl bg-zinc-950 px-6 py-10 text-white sm:px-12 sm:py-14">
        <div className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-orange-600/40 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-32 right-40 size-72 rounded-full bg-amber-400/20 blur-3xl" aria-hidden="true" />
        <div className="relative grid items-center gap-8 lg:grid-cols-[1fr_320px]">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-orange-200 ring-1 ring-white/15">
              <span className="size-1.5 rounded-full bg-orange-400" />
              Delivery de demonstração
            </span>
            <h1 className="mt-4 max-w-xl text-4xl font-extrabold tracking-tight sm:text-5xl">
              Bateu a fome? <span className="text-orange-400">Peça em poucos cliques.</span>
            </h1>
            <p className="mt-4 max-w-lg text-base text-zinc-300">
              Monte seu pedido, pague no checkout em modo de teste e acompanhe cada etapa até a entrega.
            </p>
          </div>
          <ul className="hidden gap-3 lg:grid">
            {HIGHLIGHTS.map((item) => (
              <li key={item.title} className="flex items-center gap-3 rounded-2xl bg-white/5 p-3.5 ring-1 ring-white/10">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-orange-500/15 text-orange-300">
                  <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d={item.path} />
                  </svg>
                </span>
                <span>
                  <span className="block text-sm font-semibold">{item.title}</span>
                  <span className="block text-xs text-zinc-400">{item.text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Cardápio</h2>
          <p className="mt-1 text-sm text-zinc-500">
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

      <div className="sticky top-16 z-20 -mx-4 mb-6 flex flex-col gap-3 bg-stone-50/90 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:flex-row lg:items-center">
        <div className="relative lg:w-80">
          <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-zinc-400" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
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
          <div className={`grid grid-cols-1 gap-5 transition-opacity sm:grid-cols-2 lg:grid-cols-4 ${products.isPlaceholderData ? 'opacity-60' : ''}`}>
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
        active ? 'bg-zinc-900 text-white shadow-sm' : 'bg-white text-zinc-700 ring-1 ring-inset ring-zinc-200 hover:bg-zinc-50 hover:ring-zinc-300'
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
      className="fade-up group flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-zinc-200/70 transition duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-zinc-900/5"
      style={{ animationDelay: `${index * 40}ms` }}
    >
      <div className="relative">
        <FoodArt
          name={product.name}
          category={product.category.name}
          imageUrl={product.imageUrl}
          className={`aspect-[16/9] sm:aspect-[4/3] w-full transition duration-300 group-hover:scale-[1.03] ${soldOut ? 'grayscale' : ''}`}
        />
        <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-zinc-700 shadow-sm backdrop-blur">
          {product.category.name}
        </span>
        {(soldOut || lowStock) && (
          <span
            className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-bold shadow-sm ${
              soldOut ? 'bg-zinc-900 text-white' : 'bg-amber-400 text-amber-950'
            }`}
          >
            {soldOut ? 'Esgotado' : `Últimas ${product.stock}`}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-semibold leading-snug text-zinc-900">{product.name}</h3>
        <p className="mt-1 line-clamp-2 flex-1 text-sm leading-relaxed text-zinc-500">{product.description}</p>
        <div className="mt-4 flex items-center justify-between gap-3">
          <p className="text-lg font-bold tracking-tight text-zinc-900">{formatPrice(product.price)}</p>
          {inCart > 0 ? (
            <div className="flex items-center rounded-xl bg-orange-50 ring-1 ring-orange-200">
              <button
                className="flex size-9 items-center justify-center rounded-xl text-lg font-semibold text-orange-700 hover:bg-orange-100"
                onClick={() => (inCart === 1 ? remove(product.id) : setQuantity(product.id, inCart - 1))}
                aria-label={`Diminuir ${product.name}`}
              >
                −
              </button>
              <span className="w-7 text-center text-sm font-bold text-orange-800" aria-label={`Quantidade de ${product.name}`}>
                {inCart}
              </span>
              <button
                className="flex size-9 items-center justify-center rounded-xl text-lg font-semibold text-orange-700 hover:bg-orange-100 disabled:text-orange-300"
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
              className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm shadow-orange-600/20 transition hover:bg-orange-500 active:scale-[0.97] disabled:bg-zinc-200 disabled:text-zinc-500 disabled:shadow-none"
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
