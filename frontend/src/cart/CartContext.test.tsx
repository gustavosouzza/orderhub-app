import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { CartProvider, useCart } from './CartContext'
import type { Product } from '../lib/types'

const keyboard: Product = {
  id: 1,
  name: 'X-Burger',
  description: null,
  price: 32.9,
  stock: 3,
  imageUrl: null,
  active: true,
  category: { id: 1, name: 'Lanches' },
}

const wrapper = ({ children }: { children: ReactNode }) => <CartProvider>{children}</CartProvider>

describe('carrinho', () => {
  it('soma quantidades do mesmo produto e calcula o total', () => {
    const { result } = renderHook(() => useCart(), { wrapper })

    act(() => result.current.add(keyboard))
    act(() => result.current.add(keyboard))

    expect(result.current.items).toHaveLength(1)
    expect(result.current.count).toBe(2)
    expect(result.current.total).toBeCloseTo(65.8)
  })

  it('nunca passa do estoque disponível', () => {
    const { result } = renderHook(() => useCart(), { wrapper })

    act(() => result.current.add(keyboard, 10))
    act(() => result.current.setQuantity(1, 99))

    expect(result.current.items[0].quantity).toBe(3)
  })

  it('guarda o carrinho no localStorage', () => {
    const { result } = renderHook(() => useCart(), { wrapper })

    act(() => result.current.add(keyboard))

    expect(JSON.parse(localStorage.getItem('orderhub.cart')!)[0].productId).toBe(1)
  })
})
