import { afterEach, describe, expect, it, vi } from 'vitest'
import { useCustomFetch } from '../../app/composables/useCustomFetch'
import { useProductsApi } from '../../app/composables/useProductsApi'
import {
  computeDiscountedPrice,
  extractProductDiscount,
  validateDiscountInput
} from '../../app/utils/discounts'

vi.mock('../../app/composables/useCustomFetch', () => ({
  useCustomFetch: vi.fn()
}))

vi.mock('../../app/utils/toastify', () => ({
  useAppToast: () => ({
    success: vi.fn(),
    error: vi.fn()
  })
}))

describe('product discount utilities and endpoints', () => {
  afterEach(() => {
    vi.clearAllMocks()
  })

  it('extracts active discount state and previews discounted pricing', () => {
    expect(extractProductDiscount({
      price: 15000,
      previous_price: 20000,
      has_active_discount: true
    })).toEqual({
      hasActiveDiscount: true,
      type: 'percent',
      value: 25,
      effectivePrice: 15000,
      basePrice: 20000
    })

    expect(computeDiscountedPrice(20000, 'percent', 15)).toBe(17000)
    expect(computeDiscountedPrice(20000, 'fixed', 2500)).toBe(17500)

    expect(validateDiscountInput('percent', 100, 20000)).toBe('Percentage discount must be less than 100%.')
    expect(validateDiscountInput('fixed', 20000, 20000)).toBe('Fixed discount must be less than the product price.')
    expect(validateDiscountInput('percent', 20, 20000)).toBeNull()
  })

  it('calls PUT and DELETE /api/products/{product}/discount endpoints', async () => {
    vi.mocked(useCustomFetch)
      .mockResolvedValueOnce({ status: 'success' } as never)
      .mockResolvedValueOnce({ status: 'success' } as never)

    const productsApi = useProductsApi()
    await productsApi.updateDiscount(7, { discount_type: 'percent', discount_value: 20 })
    await productsApi.removeDiscount(7)

    expect(useCustomFetch).toHaveBeenNthCalledWith(1, '/api/products/7/discount', {
      method: 'PUT',
      body: { discount_type: 'percent', discount_value: 20 }
    })
    expect(useCustomFetch).toHaveBeenNthCalledWith(2, '/api/products/7/discount', {
      method: 'DELETE'
    })
  })
})
