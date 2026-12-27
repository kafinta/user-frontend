export type DiscountType = 'percent' | 'fixed'

export interface ProductDiscountState {
  hasActiveDiscount: boolean
  type: DiscountType
  value: number | null
  effectivePrice: number
  basePrice: number
}

function toNumber(value: unknown, fallback = 0): number {
  const num = typeof value === 'string' && value.trim() !== '' ? Number(value) : Number(value)
  return Number.isFinite(num) ? num : fallback
}

export function extractProductDiscount(product: Record<string, any> | null | undefined): ProductDiscountState {
  if (!product) {
    return {
      hasActiveDiscount: false,
      type: 'percent',
      value: null,
      effectivePrice: 0,
      basePrice: 0
    }
  }

  const effectivePrice = toNumber(product.price, 0)
  const previousPrice = toNumber(product.previous_price, 0)
  const hasActiveDiscount = Boolean(
    product.has_active_discount || (previousPrice > effectivePrice && effectivePrice > 0)
  )
  const basePrice = hasActiveDiscount && previousPrice > 0 ? previousPrice : effectivePrice

  const rawType = product.discount_type ?? product.discount?.discount_type ?? product.discount?.type
  let type: DiscountType = rawType === 'fixed' ? 'fixed' : 'percent'

  const rawValue = product.discount_value ?? product.discount?.discount_value ?? product.discount?.value
  let value: number | null = rawValue !== undefined && rawValue !== null && rawValue !== ''
    ? toNumber(rawValue, 0)
    : null

  if (value === null && hasActiveDiscount && basePrice > effectivePrice) {
    value = Math.round(((basePrice - effectivePrice) / basePrice) * 100)
    type = 'percent'
  }

  return {
    hasActiveDiscount,
    type,
    value,
    effectivePrice,
    basePrice
  }
}

export function computeDiscountedPrice(basePrice: number, type: DiscountType, value: number): number {
  const base = Number(basePrice)
  const val = Number(value)
  if (!Number.isFinite(base) || base <= 0) return 0
  if (!Number.isFinite(val) || val <= 0) return base

  const raw = type === 'percent'
    ? base * (1 - val / 100)
    : base - val

  return Math.max(0, Math.round(raw * 100) / 100)
}

export function validateDiscountInput(type: DiscountType, value: number, basePrice: number): string | null {
  if (!Number.isFinite(value) || value <= 0) {
    return 'Discount value must be greater than zero.'
  }
  if (type === 'percent' && value >= 100) {
    return 'Percentage discount must be less than 100%.'
  }
  if (type === 'fixed' && Number.isFinite(basePrice) && basePrice > 0 && value >= basePrice) {
    return 'Fixed discount must be less than the product price.'
  }
  return null
}
