import { describe, expect, it } from 'vitest'
import { isCartItemUnavailable, type CartItem } from '../../app/stores/cart'

function createItem(overrides: Partial<CartItem> = {}): CartItem {
  return {
    id: 1,
    product_id: 10,
    product: {
      id: 10,
      name: 'Table',
      price: 100,
      slug: 'table'
    },
    quantity: 1,
    subtotal: 100,
    ...overrides
  }
}

describe('cart item availability', () => {
  it('allows items when the backend has not supplied availability metadata', () => {
    expect(isCartItemUnavailable(createItem())).toBe(false)
  })

  it('blocks unavailable and out-of-stock items', () => {
    expect(isCartItemUnavailable(createItem({ is_available: false }))).toBe(true)
    expect(isCartItemUnavailable(createItem({ stock_status: 'out_of_stock' }))).toBe(true)
    expect(isCartItemUnavailable(createItem({ stock_status: 'unavailable' }))).toBe(true)
  })

  it('blocks quantities above the backend maximum', () => {
    expect(isCartItemUnavailable(createItem({ quantity: 3, max_quantity: 2 }))).toBe(true)
    expect(isCartItemUnavailable(createItem({ quantity: 2, max_quantity: 2 }))).toBe(false)
  })
})
