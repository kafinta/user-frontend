import { useCustomFetch } from './useCustomFetch'
import { useAppToast } from '../utils/toastify'
import {
  normalizeVariant,
  normalizeVariantsList,
  type ProductVariant
} from '../utils/variants'

export interface VariantAttributeInput {
  attribute_id: number
  value_id: number
}

export interface UpsertVariantPayload {
  name: string
  price: number
  manage_stock: boolean
  stock_quantity?: number
  attributes?: VariantAttributeInput[]
}

function unwrapVariantData(response: any) {
  return response?.data?.variant ?? response?.data?.data ?? response?.data ?? response
}

export function useVariantsApi() {
  const toast = useAppToast()

  async function fetchProductVariants(productId: number | string): Promise<ProductVariant[]> {
    const response = await useCustomFetch<any>(`/api/products/${productId}/variants`, {
      method: 'GET'
    })
    return normalizeVariantsList(response)
  }

  async function fetchVariant(variantId: number | string): Promise<ProductVariant | null> {
    const response = await useCustomFetch<any>(`/api/products/variants/${variantId}`, {
      method: 'GET'
    })
    return normalizeVariant(unwrapVariantData(response))
  }

  async function createVariant(productId: number | string, payload: UpsertVariantPayload): Promise<ProductVariant | null> {
    const response = await useCustomFetch<any>(`/api/products/${productId}/variants`, {
      method: 'POST',
      body: payload
    })
    toast.success(response?.message || 'Variant created')
    return normalizeVariant(unwrapVariantData(response))
  }

  async function updateVariant(variantId: number | string, payload: Partial<UpsertVariantPayload>): Promise<ProductVariant | null> {
    const response = await useCustomFetch<any>(`/api/products/variants/${variantId}`, {
      method: 'PUT',
      body: payload
    })
    toast.success(response?.message || 'Variant updated')
    return normalizeVariant(unwrapVariantData(response))
  }

  async function deleteVariant(variantId: number | string): Promise<any> {
    const response = await useCustomFetch<any>(`/api/products/variants/${variantId}`, {
      method: 'DELETE'
    })
    toast.success(response?.message || 'Variant deleted')
    return response
  }

  async function uploadVariantImages(variantId: number | string, files: File[]) {
    const formData = new FormData()
    files.forEach(file => {
      formData.append('images[]', file)
    })

    const response = await useCustomFetch<any>(`/api/products/variants/${variantId}/images`, {
      method: 'POST',
      body: formData
    })
    toast.success(response?.message || 'Variant images uploaded')
    return response
  }

  async function deleteVariantImage(variantId: number | string, imageId: number | string) {
    const response = await useCustomFetch<any>(`/api/products/variants/${variantId}/images/${imageId}`, {
      method: 'DELETE'
    })
    toast.success(response?.message || 'Variant image removed')
    return response
  }

  return {
    fetchProductVariants,
    fetchVariant,
    createVariant,
    updateVariant,
    deleteVariant,
    uploadVariantImages,
    deleteVariantImage
  }
}
