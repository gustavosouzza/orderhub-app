import { useEffect, useState } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../lib/api'
import { usePageTitle } from '../../lib/usePageTitle'
import { formatPrice } from '../../lib/format'
import type { Category, Page, Product } from '../../lib/types'
import { Icon } from '../../components/Icon'
import { ConfirmDialog } from '../../components/Modal'
import { Button, EmptyState, ErrorState, ListSkeleton, Pagination, inputClass } from '../../components/ui'
import { FoodArt } from '../../components/FoodArt'
import { useToast } from '../../components/Toast'
import { ProductForm } from './ProductForm'

export function AdminProductsPage() {
  usePageTitle('Itens do cardápio')
  const [page, setPage] = useState(0)
  const [search, setSearch] = useState('')
  const [q, setQ] = useState('')
  const [category, setCategory] = useState('')
  const [editing, setEditing] = useState<Product | 'new' | null>(null)
  const [deactivating, setDeactivating] = useState<Product | null>(null)
  const queryClient = useQueryClient()
  const { notify } = useToast()

  // Espera uma pausa na digitação para não buscar a cada letra.
  useEffect(() => {
    const timer = setTimeout(() => {
      setQ(search.trim())
      setPage(0)
    }, 300)
    return () => clearTimeout(timer)
  }, [search])

  const products = useQuery({
    queryKey: ['admin-products', { q, category, page }],
    queryFn: () => {
      const query = new URLSearchParams({ page: String(page), size: '10' })
      if (q) query.set('q', q)
      if (category) query.set('category', category)
      return api<Page<Product>>(`/admin/products?${query}`, { auth: true })
    },
    placeholderData: keepPreviousData,
  })
  const categories = useQuery({ queryKey: ['categories'], queryFn: () => api<Category[]>('/categories') })

  const toggle = useMutation({
    mutationFn: async (product: Product) => {
      if (product.active) await api<void>(`/admin/products/${product.id}`, { method: 'DELETE', auth: true })
      else await api<Product>(`/admin/products/${product.id}/activate`, { method: 'PATCH', auth: true })
    },
    onSuccess: (_, product) => {
      queryClient.invalidateQueries({ queryKey: ['admin-products'] })
      queryClient.invalidateQueries({ queryKey: ['products'] })
      notify(product.active ? `${product.name} saiu do cardápio` : `${product.name} voltou ao cardápio`, 'info')
    },
    onError: (error) => notify(error.message, 'error'),
    onSettled: () => setDeactivating(null),
  })

  const actions = (product: Product, className: string) => (
    <>
      <Button variant="secondary" className={className} onClick={() => setEditing(product)}>
        Editar
      </Button>
      <Button
        variant={product.active ? 'danger' : 'secondary'}
        className={className}
        loading={toggle.isPending && toggle.variables?.id === product.id}
        onClick={() => (product.active ? setDeactivating(product) : toggle.mutate(product))}
      >
        {product.active ? 'Desativar' : 'Reativar'}
      </Button>
    </>
  )

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <p className="max-w-xl text-sm text-muted">
          Itens desativados somem do cardápio, mas os pedidos antigos continuam intactos.
        </p>
        <Button className="min-h-11" onClick={() => setEditing('new')} disabled={!categories.data}>
          <Icon name="plus" className="size-4" strokeWidth={2.5} />
          Novo item
        </Button>
      </div>
      <div className="mb-6 grid gap-3 sm:grid-cols-[1fr_14rem]">
        <div className="relative">
          <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" strokeWidth={2} />
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar item..." aria-label="Buscar item" className={`${inputClass} pl-10`} />
        </div>
        <select
          value={category}
          onChange={(event) => {
            setCategory(event.target.value)
            setPage(0)
          }}
          aria-label="Filtrar por categoria"
          className={inputClass}
        >
          <option value="">Todas as categorias</option>
          {categories.data?.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </div>
      {categories.isError && (
        <div className="mb-6">
          <ErrorState message="Não deu para carregar as categorias, e sem elas não é possível criar itens." onRetry={() => categories.refetch()} />
        </div>
      )}

      {editing && (
        <ProductForm
          // Sem a key, trocar de item manteria no formulário os dados do item anterior.
          key={editing === 'new' ? 'new' : editing.id}
          product={editing === 'new' ? null : editing}
          categories={categories.data ?? []}
          onClose={() => setEditing(null)}
          onSaved={() => {
            notify(editing === 'new' ? 'Item criado' : 'Alterações salvas')
            setEditing((current) => (current === editing ? null : current))
            queryClient.invalidateQueries({ queryKey: ['admin-products'] })
            queryClient.invalidateQueries({ queryKey: ['products'] })
          }}
        />
      )}
      {deactivating && (
        <ConfirmDialog
          title={`Desativar ${deactivating.name}?`}
          confirmLabel="Desativar item"
          loading={toggle.isPending}
          onConfirm={() => toggle.mutate(deactivating)}
          onClose={() => setDeactivating(null)}
        >
          O item sai do cardápio na hora. Você pode reativá-lo quando quiser.
        </ConfirmDialog>
      )}

      {products.isPending ? (
        <ListSkeleton label="Carregando os itens" />
      ) : products.isError ? (
        <ErrorState message={products.error.message} onRetry={() => products.refetch()} />
      ) : products.data.content.length === 0 ? (
        <EmptyState icon="search" title="Nenhum item encontrado" description="Tente outra busca ou outra categoria." />
      ) : (
        <>
          {/* Abaixo de lg a tabela não cabe: cada item vira um card, com as ações sempre à vista. */}
          <ul className="grid gap-3 md:grid-cols-2 lg:hidden">
            {products.data.content.map((product) => (
              <li key={product.id} className="flex flex-col gap-4 card p-4">
                <div className="flex items-start gap-3">
                  <FoodArt name={product.name} category={product.category.name} imageUrl={product.imageUrl} className={`size-14 shrink-0 rounded-xl ${product.active ? '' : 'opacity-50 grayscale'}`} />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-ink">{product.name}</p>
                    <p className="text-xs text-muted">
                      {product.category.name} ·{' '}
                      <span className={isLowStock(product) ? 'font-semibold text-warning' : ''}>{product.stock} em estoque</span>
                    </p>
                    <div className="mt-2">
                      <ActiveBadge active={product.active} />
                    </div>
                  </div>
                  <p className="shrink-0 font-bold">{formatPrice(product.price)}</p>
                </div>
                <div className="mt-auto grid grid-cols-2 gap-2">{actions(product, 'min-h-11')}</div>
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto card lg:block">
            <table className="w-full text-sm">
              <thead className="border-b border-line bg-sunken/60 text-left text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-5 py-3 font-medium">Produto</th>
                  <th className="px-5 py-3 font-medium">Categoria</th>
                  <th className="px-5 py-3 text-right font-medium">Preço</th>
                  <th className="px-5 py-3 text-right font-medium">Estoque</th>
                  <th className="px-5 py-3 font-medium">Situação</th>
                  <th className="px-5 py-3 text-right font-medium">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {products.data.content.map((product) => (
                  <tr key={product.id} className={product.active ? '' : 'bg-sunken/60 text-muted'}>
                    <td className="px-5 py-3 font-medium">
                      <span className="flex items-center gap-3">
                        <FoodArt name={product.name} category={product.category.name} imageUrl={product.imageUrl} className={`size-11 shrink-0 rounded-xl ${product.active ? '' : 'opacity-50 grayscale'}`} />
                        {product.name}
                      </span>
                    </td>
                    <td className="px-5 py-3">{product.category.name}</td>
                    <td className="px-5 py-3 text-right">{formatPrice(product.price)}</td>
                    <td className={`px-5 py-3 text-right ${isLowStock(product) ? 'font-semibold text-warning' : ''}`}>
                      {product.stock}
                    </td>
                    <td className="px-5 py-3">
                      <ActiveBadge active={product.active} />
                    </td>
                    <td className="space-x-2 whitespace-nowrap px-5 py-3 text-right">
                      {actions(product, 'px-3 py-1.5 text-xs')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} totalPages={products.data.totalPages} onChange={setPage} />
        </>
      )}
    </div>
  )
}

const isLowStock = (product: Product) => product.active && product.stock <= 5

function ActiveBadge({ active }: { active: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${active ? 'bg-success-soft text-success ring-success/30' : 'bg-sunken text-muted ring-line-strong'}`}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {active ? 'No cardápio' : 'Desativado'}
    </span>
  )
}
