import { afterEach, describe, expect, it, vi } from 'vitest'
import { useCustomFetch } from '../../app/composables/useCustomFetch'
import { useVariantsApi } from '../../app/composables/useVariantsApi'
import {
  getVariantMaxQuantity,
  isVariantPurchasable,
  normalizeVariantsList,
  pickDefaultVariant
} from '../../app/utils/variants'

vi.mock('../../app/composables/useCustomFetch', () => ({
  useCustomFetch: vi.fn()
}))

vi.mock('../../app/utils/toastify', () => ({
  useAppToast: () => ({
    success: vi.fn(),
    error: vi.fn()
  })
}))

describe('product variants utilities and composable', () => {
  afterEach(() => {
    vi.clearAllMocks()
  })

  it('normalizes ProductResource and VariantController variant payloads', () => {
    const variants = normalizeVariantsList({
      status: 'success',
      data: [
        {
          id: 4,
          name: 'Walnut / Large',
          price: '185000.00',
          manage_stock: true,
          stock_quantity: 5,
          is_in_stock: true,
          images: [{ id: 9, url: 'https://cdn.test/variant.jpg' }],
          attributes: [
            {
              id: 1,
              name: 'Color',
              value: { id: 7, name: 'Walnut', representation: { hex: '#5C4033' } }
            }
          ]
        },
        {
          id: 5,
          name: 'Oak / Small',
          price: '140000',
          manage_stock: true,
          stock_quantity: 0,
          is_in_stock: false,
          images: [],
          attributes: []
        }
      ]
    })

    expect(variants).toHaveLength(2)
    expect(variants[0]).toMatchObject({
      id: 4,
      name: 'Walnut / Large',
      price: 185000,
      manage_stock: true,
      stock_quantity: 5,
      is_in_stock: true,
      max_quantity: 5
    })
    expect(variants[0]?.attributes[0]?.value?.representation?.hex).toBe('#5C4033')

    expect(isVariantPurchasable(variants[0])).toBe(true)
    expect(isVariantPurchasable(variants[1])).toBe(false)
    expect(getVariantMaxQuantity(variants[0])).toBe(5)
    expect(pickDefaultVariant([variants[1]!, variants[0]!])?.id).toBe(4)
  })

  it('calls seller/public variant CRUD and variant image endpoints', async () => {
    vi.mocked(useCustomFetch)
      .mockResolvedValueOnce({ data: [] } as never)
      .mockResolvedValueOnce({ data: { id: 10, name: 'Ash / M', price: 95000 } } as never)
      .mockResolvedValueOnce({ data: { id: 10, name: 'Ash / L', price: 99000 } } as never)
      .mockResolvedValueOnce({ status: 'success' } as never)
      .mockResolvedValueOnce({ status: 'success' } as never)
      .mockResolvedValueOnce({ status: 'success' } as never)

    const variantsApi = useVariantsApi()
    await variantsApi.fetchProductVariants(12)
    await variantsApi.createVariant(12, {
      name: 'Ash / M',
      price: 95000,
      manage_stock: true,
      stock_quantity: 4,
      attributes: [{ attribute_id: 1, value_id: 7 }]
    })
    await variantsApi.updateVariant(10, { name: 'Ash / L', price: 99000 })
    await variantsApi.uploadVariantImages(10, [])
    await variantsApi.deleteVariantImage(10, 88)
    await variantsApi.deleteVariant(10)

    expect(useCustomFetch).toHaveBeenNthCalledWith(1, '/api/products/12/variants', { method: 'GET' })
    expect(useCustomFetch).toHaveBeenNthCalledWith(2, '/api/products/12/variants', {
      method: 'POST',
      body: {
        name: 'Ash / M',
        price: 95000,
        manage_stock: true,
        stock_quantity: 4,
        attributes: [{ attribute_id: 1, value_id: 7 }]
      }
    })
    expect(useCustomFetch).toHaveBeenNthCalledWith(3, '/api/products/variants/10', {
      method: 'PUT',
      body: { name: 'Ash / L', price: 99000 }
    })
    expect(useCustomFetch).toHaveBeenNthCalledWith(4, '/api/products/variants/10/images', {
      method: 'POST',
      body: expect.any(FormData)
    })
    expect(useCustomFetch).toHaveBeenNthCalledWith(5, '/api/products/variants/10/images/88', {
      method: 'DELETE'
    })
    expect(useCustomFetch).toHaveBeenNthCalledWith(6, '/api/products/variants/10', {
      method: 'DELETE'
    })
  })
})
