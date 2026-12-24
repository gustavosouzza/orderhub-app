import { useEffect, useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router'
import { api } from '../lib/api'
import { usePageTitle } from '../lib/usePageTitle'
import { formatPrice } from '../lib/format'
import type { Category, Page, Product } from '../lib/types'
import { useCart } from '../cart/CartContext'
import { FoodArt } from '../components/FoodArt'
import { Icon, type IconName } from '../components/Icon'
import { QuantityStepper } from '../components/QuantityStepper'
import { useToast } from '../components/Toast'
import { Button, EmptyState, ErrorState, Pagination, ProductGridSkeleton, inputClass } from '../components/ui'

const SORTS = [
  { value: 'name,asc', label: 'Nome (A-Z)' },
  { value: 'price,asc', label: 'Menor preço' },
  { value: 'price,desc', label: 'Maior preço' },
]

const HIGHLIGHTS: { text: string; icon: IconName }[] = [
  { text: 'Entrega grátis', icon: 'truck' },
  { text: 'Pagamento seguro', icon: 'card' },
  { text: 'Acompanhe cada etapa', icon: 'receipt' },
]

export function CatalogPage() {
  usePageTitle('Cardápio')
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
      <section className="mb-8 grid overflow-hidden rounded-card bg-brand text-white sm:mb-12 md:grid-cols-2">
        <div className="flex flex-col items-start justify-center p-6 sm:p-10 lg:p-14">
          <h1 className="title-display text-4xl leading-none sm:text-6xl lg:text-7xl">
            Fome de <span className="text-mustard">verdade.</span>
          </h1>
          <p className="mt-3 max-w-md text-base sm:mt-5 sm:text-lg">
            Hambúrguer artesanal, porções e sobremesas. Peça, pague e acompanhe até chegar na sua porta.
          </p>
          <a
            href="#cardapio"
            className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-control bg-mustard px-5 text-sm font-bold text-ink transition hover:bg-mustard-soft focus-visible:outline-white sm:mt-7 sm:min-h-12 sm:text-base"
          >
            Ver cardápio
            <Icon name="arrowRight" className="size-4" strokeWidth={2.5} />
          </a>
          <ul className="mt-7 hidden flex-wrap gap-x-5 gap-y-2 text-sm font-medium sm:flex">
            {HIGHLIGHTS.map((item) => (
              <li key={item.text} className="flex items-center gap-2">
                <Icon name={item.icon} className="size-4 text-mustard" strokeWidth={2} />
                {item.text}
              </li>
            ))}
          </ul>
        </div>
        <img src="/produtos/veggie-burger.jpg" alt="" className="h-40 w-full object-cover sm:h-64 md:h-full" />
      </section>

      <div id="cardapio" className="mb-3 flex scroll-mt-20 items-end justify-between gap-4">
        <div>
          <h2 className="title-display text-3xl sm:text-4xl">Cardápio</h2>
          <p className="mt-1 text-sm text-muted">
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

      <div className="sticky top-16 z-20 -mx-4 mb-6 flex flex-col gap-3 bg-canvas/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:flex-row lg:items-center">
        <div className="relative lg:w-80">
          <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" strokeWidth={2} />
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
      className={`min-h-11 shrink-0 rounded-full px-4 text-sm font-semibold transition ${
        active ? 'bg-ink text-white' : 'bg-surface text-ink ring-1 ring-inset ring-line-strong hover:bg-sunken'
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
      className="card fade-up group flex overflow-hidden transition duration-200 hover:-translate-y-0.5 sm:flex-col"
      style={{ animationDelay: `${index * 40}ms` }}
    >
      <div className="relative w-32 shrink-0 overflow-hidden sm:w-auto">
        <FoodArt
          name={product.name}
          category={product.category.name}
          imageUrl={product.imageUrl}
          className={`h-full min-h-32 w-full transition sm:aspect-[4/3] sm:h-auto duration-300 group-hover:scale-[1.03] ${soldOut ? 'grayscale' : ''}`}
        />
        <span className="absolute left-3 top-3 hidden rounded-full bg-surface/95 px-2.5 py-1 text-[11px] font-semibold text-ink sm:inline">
          {product.category.name}
        </span>
        {(soldOut || lowStock) && (
          <span
            className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-bold shadow-sm ${
              soldOut ? 'bg-ink text-white' : 'bg-mustard text-ink'
            }`}
          >
            {soldOut ? 'Esgotado' : `Últimas ${product.stock}`}
          </span>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-3.5 sm:p-4">
        <h3 className="font-semibold leading-snug text-ink">{product.name}</h3>
        <p className="mt-1 line-clamp-2 flex-1 text-[13px] leading-snug text-muted sm:text-sm sm:leading-relaxed">{product.description}</p>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 sm:mt-4 sm:gap-3">
          <p className="font-display text-xl font-semibold text-brand sm:text-2xl">{formatPrice(product.price)}</p>
          {inCart > 0 ? (
            <QuantityStepper
              name={product.name}
              value={inCart}
              min={0}
              max={product.stock}
              onChange={(quantity) => (quantity === 0 ? remove(product.id) : setQuantity(product.id, quantity))}
            />
          ) : (
            <Button
              variant={soldOut ? 'secondary' : 'primary'}
              disabled={soldOut}
              className="min-h-11 px-3 sm:min-h-9 sm:py-2"
              onClick={() => {
                add(product)
                notify(`${product.name} foi para o carrinho`)
              }}
            >
              {!soldOut && <Icon name="plus" className="size-4" strokeWidth={2.5} />}
              {soldOut ? 'Esgotado' : 'Adicionar'}
            </Button>
          )}
        </div>
      </div>
    </article>
  )
}
