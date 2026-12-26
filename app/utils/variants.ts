export interface ProductVariantImage {
  id?: number | string
  path?: string
  url?: string
}

export interface ProductVariantAttribute {
  id: number
  name: string
  value?: {
    id?: number
    name?: string
    custom_value?: string | null
    representation?: {
      hex?: string
      [key: string]: any
    } | null
  } | null
}

export interface ProductVariant {
  id: number
  product_id?: number
  name: string
  price: number
  previous_price?: number | null
  manage_stock: boolean
  stock_quantity: number
  is_in_stock: boolean
  is_available?: boolean
  stock_status?: 'in_stock' | 'low_stock' | 'out_of_stock' | 'unavailable' | string
  max_quantity?: number | null
  images: ProductVariantImage[]
  attributes: ProductVariantAttribute[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function toNumber(value: unknown, fallback = 0): number {
  const num = typeof value === 'string' && value.trim() !== '' ? Number(value) : Number(value)
  return Number.isFinite(num) ? num : fallback
}

function normalizeVariantImages(rawImages: unknown): ProductVariantImage[] {
  if (!Array.isArray(rawImages)) return []
  return rawImages
    .filter(item => typeof item === 'string' || isRecord(item))
    .map(item => {
      if (typeof item === 'string') {
        return { path: item, url: item }
      }
      return {
        id: item.id as number | string | undefined,
        path: typeof item.path === 'string' ? item.path : undefined,
        url: typeof item.url === 'string' ? item.url : undefined
      }
    })
    .filter(img => Boolean(img.path || img.url))
}

function normalizeVariantAttributes(rawAttributes: unknown): ProductVariantAttribute[] {
  if (!Array.isArray(rawAttributes)) return []
  return rawAttributes
    .filter(isRecord)
    .map(attr => {
      const value = isRecord(attr.value) ? attr.value : null
      const representation = value && isRecord(value.representation) ? value.representation : null
      return {
        id: Number(attr.id ?? attr.attribute_id ?? 0),
        name: String(attr.name ?? attr.attribute_name ?? ''),
        value: value
          ? {
              id: value.id !== undefined && value.id !== null ? Number(value.id) : undefined,
              name: typeof value.name === 'string' ? value.name : undefined,
              custom_value: typeof value.custom_value === 'string' ? value.custom_value : null,
              representation: representation
                ? {
                    ...representation,
                    hex: typeof representation.hex === 'string' ? representation.hex : undefined
                  }
                : null
            }
          : null
      }
    })
    .filter(attr => Number.isFinite(attr.id) && attr.id > 0)
}

/**
 * Normalizes a single product variant payload from ProductResource or VariantController.
 */
export function normalizeVariant(raw: unknown): ProductVariant | null {
  if (!isRecord(raw) || raw.id === undefined || raw.id === null) return null

  const manageStock = Boolean(raw.manage_stock)
  const stockQuantity = Math.max(0, Math.floor(toNumber(raw.stock_quantity, 0)))
  const explicitInStock = typeof raw.is_in_stock === 'boolean'
    ? raw.is_in_stock
    : (!manageStock || stockQuantity > 0)

  const maxQtyRaw = raw.max_quantity
  const maxQuantity = typeof maxQtyRaw === 'number' && Number.isFinite(maxQtyRaw)
    ? Math.max(0, Math.floor(maxQtyRaw))
    : (manageStock ? stockQuantity : null)

  return {
    id: Number(raw.id),
    product_id: raw.product_id !== undefined && raw.product_id !== null ? Number(raw.product_id) : undefined,
    name: String(raw.name ?? 'Variant'),
    price: toNumber(raw.price, 0),
    previous_price: raw.previous_price !== undefined && raw.previous_price !== null
      ? toNumber(raw.previous_price, 0)
      : null,
    manage_stock: manageStock,
    stock_quantity: stockQuantity,
    is_in_stock: explicitInStock,
    is_available: typeof raw.is_available === 'boolean' ? raw.is_available : undefined,
    stock_status: typeof raw.stock_status === 'string' ? raw.stock_status : undefined,
    max_quantity: maxQuantity,
    images: normalizeVariantImages(raw.images),
    attributes: normalizeVariantAttributes(raw.attributes)
  }
}

/**
 * Normalizes a variant collection from either ProductResource.variants or GET /api/products/{id}/variants.
 */
export function normalizeVariantsList(response: unknown): ProductVariant[] {
  if (Array.isArray(response)) {
    return response.map(normalizeVariant).filter((v): v is ProductVariant => v !== null)
  }

  let payload: unknown = response
  for (let depth = 0; depth < 2; depth += 1) {
    if (!isRecord(payload) || !('data' in payload) || payload.data === undefined || payload.data === null) {
      break
    }
    if ('variants' in payload) break
    payload = payload.data
  }

  const rawList = Array.isArray(payload)
    ? payload
    : (isRecord(payload) && Array.isArray(payload.variants) ? payload.variants : [])

  return rawList.map(normalizeVariant).filter((v): v is ProductVariant => v !== null)
}

/**
 * Computes the selectable maximum quantity for a variant (null = unlimited).
 */
export function getVariantMaxQuantity(variant: ProductVariant | null | undefined): number | null {
  if (!variant) return null
  if (!variant.manage_stock) return null
  return Math.max(0, Math.floor(Number(variant.stock_quantity) || 0))
}

/**
 * Returns whether a variant is available for purchase.
 */
export function isVariantPurchasable(variant: ProductVariant | null | undefined): boolean {
  if (!variant) return false
  if (variant.is_available === false) return false
  if (variant.stock_status === 'out_of_stock' || variant.stock_status === 'unavailable') return false
  if (variant.manage_stock) {
    return variant.stock_quantity > 0 && variant.is_in_stock !== false
  }
  return variant.is_in_stock !== false
}

/**
 * Picks the first purchasable variant, falling back to the first variant in the list.
 */
export function pickDefaultVariant(variants: ProductVariant[]): ProductVariant | null {
  if (!variants.length) return null
  return variants.find(isVariantPurchasable) || variants[0] || null
}
