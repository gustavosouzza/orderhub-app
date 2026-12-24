import { useState, type FormEvent } from 'react'
import { ApiError, api } from '../../lib/api'
import type { Category, Product } from '../../lib/types'
import { FoodArt } from '../../components/FoodArt'
import { Modal } from '../../components/Modal'
import { Button, Field, inputClass } from '../../components/ui'

/** Criação e edição de um item do cardápio, em uma janela. */
export function ProductForm({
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
  // Números ficam como texto enquanto são digitados, para o campo poder ficar vazio.
  const [form, setForm] = useState({
    name: product?.name ?? '',
    description: product?.description ?? '',
    price: product ? String(product.price) : '',
    stock: product ? String(product.stock) : '',
    imageUrl: product?.imageUrl ?? '',
    categoryId: product?.category.id ?? categories[0]?.id,
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const set = (key: 'name' | 'description' | 'price' | 'stock' | 'imageUrl') => (event: { target: { value: string } }) => {
    const { value } = event.target
    setForm((current) => ({ ...current, [key]: value }))
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    // O básico é conferido aqui, com mensagens claras; o resto fica com a API.
    const missing: Record<string, string> = {}
    if (!form.name.trim()) missing.name = 'Informe o nome.'
    if (form.price === '') missing.price = 'Informe o preço.'
    else if (Number(form.price) <= 0) missing.price = 'O preço precisa ser maior que zero.'
    if (form.stock === '') missing.stock = 'Informe o estoque.'
    setErrors(missing)
    if (Object.keys(missing).length > 0) return

    setSaving(true)
    try {
      const body = {
        name: form.name.trim(),
        description: form.description.trim() || null,
        price: form.price === '' ? null : Number(form.price),
        stock: form.stock === '' ? null : Number(form.stock),
        imageUrl: form.imageUrl.trim() || null,
        categoryId: form.categoryId,
      }
      if (product) await api<Product>(`/admin/products/${product.id}`, { method: 'PUT', auth: true, body })
      else await api<Product>('/admin/products', { method: 'POST', auth: true, body })
      onSaved()
    } catch (err) {
      if (err instanceof ApiError) setErrors(err.fieldErrors)
      setError(err instanceof ApiError ? err.message : 'Não foi possível salvar o item.')
    } finally {
      setSaving(false)
    }
  }

  const imageUrl = form.imageUrl.trim()
  const categoryName = categories.find((category) => category.id === form.categoryId)?.name ?? ''

  return (
    <Modal title={product ? `Editar ${product.name}` : 'Novo item do cardápio'} onClose={onClose} busy={saving}>
      <form onSubmit={submit} noValidate>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Nome" error={errors.name}>
            <input className={inputClass} value={form.name} onChange={set('name')} maxLength={120} data-autofocus />
          </Field>
          <Field label="Categoria" error={errors.categoryId}>
            <select className={inputClass} value={form.categoryId} onChange={(event) => setForm({ ...form, categoryId: Number(event.target.value) })}>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Preço (R$)" error={errors.price}>
            <input type="number" inputMode="decimal" step="0.01" min="0.01" className={inputClass} value={form.price} onChange={set('price')} />
          </Field>
          <Field label="Estoque" error={errors.stock}>
            <input type="number" inputMode="numeric" min="0" className={inputClass} value={form.stock} onChange={set('stock')} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Descrição" error={errors.description}>
              <textarea rows={2} className={inputClass} value={form.description} onChange={set('description')} maxLength={1000} />
            </Field>
          </div>
          <div className="flex items-start gap-4 sm:col-span-2">
            {/* A key refaz a prévia a cada endereço, mesmo depois de um que não carregou. */}
            <FoodArt key={imageUrl} name={form.name} category={categoryName} imageUrl={imageUrl || null} className="size-20 shrink-0 rounded-xl" />
            <div className="min-w-0 flex-1">
              <Field label="Endereço da foto (opcional)" error={errors.imageUrl}>
                <input className={inputClass} value={form.imageUrl} onChange={set('imageUrl')} maxLength={500} placeholder="https://... ou /produtos/foto.jpg" />
              </Field>
              <p className="mt-1 text-xs text-muted">Sem foto, o cardápio mostra uma ilustração.</p>
            </div>
          </div>
        </div>
        {error && Object.keys(errors).length === 0 && (
          <p className="mt-4 rounded-xl bg-danger-soft px-3 py-2.5 text-sm text-danger" role="alert">
            {error}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-3">
          <Button type="button" variant="ghost" className="min-h-11" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" className="min-h-11" loading={saving}>
            Salvar
          </Button>
        </div>
      </form>
    </Modal>
  )
}
