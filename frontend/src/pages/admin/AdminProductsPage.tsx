import { useState, type FormEvent } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError, api } from '../../lib/api'
import { formatPrice } from '../../lib/format'
import type { Category, Page, Product, ProductInput } from '../../lib/types'
import { Button, ErrorState, Field, LoadingState, Pagination, inputClass } from '../../components/ui'
import { FoodArt } from '../../components/FoodArt'
import { useToast } from '../../components/Toast'

const EMPTY: ProductInput = { name: '', description: '', price: 0, stock: 0, imageUrl: '', categoryId: 0 }

export function AdminProductsPage() {
  const [page, setPage] = useState(0)
  const [editing, setEditing] = useState<Product | 'new' | null>(null)
  const queryClient = useQueryClient()
  const { notify } = useToast()

  const products = useQuery({
    queryKey: ['admin-products', page],
    queryFn: () => api<Page<Product>>(`/admin/products?page=${page}&size=10`, { auth: true }),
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
  })

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <p className="max-w-xl text-sm text-stone-400">
          Itens desativados somem do cardápio, mas os pedidos antigos continuam intactos.
        </p>
        <Button onClick={() => setEditing('new')}>+ Novo item</Button>
      </div>

      {editing && (
        <ProductForm
          product={editing === 'new' ? null : editing}
          categories={categories.data ?? []}
          onClose={() => setEditing(null)}
          onSaved={() => {
            notify(editing === 'new' ? 'Item criado' : 'Alterações salvas')
            setEditing(null)
            queryClient.invalidateQueries({ queryKey: ['admin-products'] })
            queryClient.invalidateQueries({ queryKey: ['products'] })
          }}
        />
      )}

      {products.isPending ? (
        <LoadingState />
      ) : products.isError ? (
        <ErrorState message={products.error.message} onRetry={() => products.refetch()} />
      ) : (
        <>
          <div className="overflow-x-auto rounded-3xl bg-stone-900 ring-1 ring-stone-800">
            <table className="w-full text-sm">
              <thead className="border-b border-stone-800 bg-stone-950/40 text-left text-xs uppercase tracking-wide text-stone-400">
                <tr>
                  <th className="px-5 py-3 font-medium">Produto</th>
                  <th className="px-5 py-3 font-medium">Categoria</th>
                  <th className="px-5 py-3 text-right font-medium">Preço</th>
                  <th className="px-5 py-3 text-right font-medium">Estoque</th>
                  <th className="px-5 py-3 font-medium">Situação</th>
                  <th className="px-5 py-3 text-right font-medium">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-800">
                {products.data.content.map((product) => (
                  <tr key={product.id} className={product.active ? '' : 'bg-stone-950/40 text-stone-500'}>
                    <td className="px-5 py-3 font-medium">
                      <span className="flex items-center gap-3">
                        <FoodArt name={product.name} category={product.category.name} imageUrl={product.imageUrl} className={`size-11 shrink-0 rounded-xl ${product.active ? '' : 'opacity-50 grayscale'}`} />
                        {product.name}
                      </span>
                    </td>
                    <td className="px-5 py-3">{product.category.name}</td>
                    <td className="px-5 py-3 text-right">{formatPrice(product.price)}</td>
                    <td className={`px-5 py-3 text-right ${product.stock <= 5 && product.active ? 'font-semibold text-amber-300' : ''}`}>
                      {product.stock}
                    </td>
                    <td className="px-5 py-3">
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${product.active ? 'bg-emerald-500/10 text-emerald-300 ring-emerald-400/30' : 'bg-stone-800 text-stone-400 ring-stone-500/30'}`}>
                        <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
                        {product.active ? 'No cardápio' : 'Desativado'}
                      </span>
                    </td>
                    <td className="space-x-2 px-5 py-3 text-right">
                      <Button variant="secondary" className="px-3 py-1.5 text-xs" onClick={() => setEditing(product)}>
                        Editar
                      </Button>
                      <Button
                        variant={product.active ? 'danger' : 'secondary'}
                        className="px-3 py-1.5 text-xs"
                        loading={toggle.isPending && toggle.variables?.id === product.id}
                        onClick={() => toggle.mutate(product)}
                      >
                        {product.active ? 'Desativar' : 'Reativar'}
                      </Button>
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

function ProductForm({
  product,
  categories,
  onClose,
  onSaved,
}: {
  product: Product | null
  categories: Category[]
  onClose: () => void
  onSaved: () => void
}) {
  const [form, setForm] = useState<ProductInput>(
    product
      ? {
          name: product.name,
          description: product.description ?? '',
          price: product.price,
          stock: product.stock,
          imageUrl: product.imageUrl ?? '',
          categoryId: product.category.id,
        }
      : { ...EMPTY, categoryId: categories[0]?.id ?? 0 },
  )
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setSaving(true)
    setErrors({})
    setError(null)
    try {
      const body = { ...form, imageUrl: form.imageUrl || null, description: form.description || null }
      if (product) await api<Product>(`/admin/products/${product.id}`, { method: 'PUT', auth: true, body })
      else await api<Product>('/admin/products', { method: 'POST', auth: true, body })
      onSaved()
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fieldErrors)
        setError(err.message)
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="fade-up mb-8 rounded-3xl bg-stone-900 p-6 shadow-lg shadow-black/30 ring-1 ring-orange-500/30" noValidate>
      <h2 className="mb-5 font-semibold">{product ? `Editar ${product.name}` : 'Novo item do cardápio'}</h2>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Nome" error={errors.name}>
          <input className={inputClass} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </Field>
        <Field label="Categoria" error={errors.categoryId}>
          <select className={inputClass} value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: Number(e.target.value) })}>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Preço (R$)" error={errors.price}>
          <input type="number" step="0.01" min="0" className={inputClass} value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} />
        </Field>
        <Field label="Estoque" error={errors.stock}>
          <input type="number" min="0" className={inputClass} value={form.stock} onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Descrição" error={errors.description}>
            <textarea rows={2} className={inputClass} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </Field>
        </div>
      </div>
      {error && Object.keys(errors).length === 0 && <p className="mt-4 text-sm text-rose-400">{error}</p>}
      <div className="mt-6 flex justify-end gap-3">
        <Button type="button" variant="ghost" onClick={onClose}>
          Cancelar
        </Button>
        <Button type="submit" loading={saving}>
          Salvar
        </Button>
      </div>
    </form>
  )
}
