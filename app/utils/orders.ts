export interface OrdersPagination {
  current_page: number
  last_page: number
  per_page: number
  total: number
  has_more_pages: boolean
}

export interface PaginatedOrdersResult<T = any> {
  orders: T[]
  pagination: OrdersPagination | null
}

export interface ShippingMethod {
  id: string
  name: string
  description?: string
  price: number
  original_price?: number
  is_free: boolean
  free_above: number | null
  delivery_estimate?: string
}

export interface OrderRefundInfo {
  status: string
  reason: string | null
  rejectionReason: string | null
  amount: number | string | null
  createdAt: string | null
}

export interface OrderRefundState {
  isPaid: boolean
  paidAt: string | null
  withinWindow: boolean | null
  existingRefund: OrderRefundInfo | null
  canRequest: boolean
  windowMessage: string
}

const REFUND_WINDOW_MS = 24 * 60 * 60 * 1000

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function unwrapPayload(response: unknown): unknown {
  let payload: unknown = response

  for (let depth = 0; depth < 2; depth += 1) {
    if (!isRecord(payload) || !('data' in payload) || payload.data === undefined || payload.data === null) {
      break
    }
    payload = payload.data
  }

  return payload
}

function normalizePagination(raw: unknown, fallbackCount: number): OrdersPagination | null {
  if (!isRecord(raw)) return null

  const currentPage = Math.max(1, Number(raw.current_page) || 1)
  const lastPage = Math.max(1, Number(raw.last_page) || 1)
  const perPage = Math.max(1, Number(raw.per_page) || Math.max(fallbackCount, 15))
  const total = Number.isFinite(Number(raw.total)) ? Number(raw.total) : fallbackCount
  const hasMorePages = typeof raw.has_more_pages === 'boolean'
    ? raw.has_more_pages
    : currentPage < lastPage

  return {
    current_page: currentPage,
    last_page: lastPage,
    per_page: perPage,
    total,
    has_more_pages: hasMorePages
  }
}

/**
 * Normalizes paginated or legacy-array order list responses from buyer and seller endpoints.
 */
export function normalizeOrdersPage<T = any>(response: unknown): PaginatedOrdersResult<T> {
  const data = unwrapPayload(response)

  if (Array.isArray(data)) {
    return {
      orders: data as T[],
      pagination: null
    }
  }

  if (isRecord(data) && Array.isArray(data.orders)) {
    return {
      orders: data.orders as T[],
      pagination: normalizePagination(data.pagination, data.orders.length)
    }
  }

  const message = isRecord(data) && typeof data.message === 'string'
    ? data.message
    : 'Unable to load orders.'
  throw new Error(message)
}

/**
 * Normalizes shipping options returned by GET /api/checkout/shipping-methods.
 */
export function normalizeShippingMethods(response: unknown): ShippingMethod[] {
  const data = unwrapPayload(response)
  const list = Array.isArray(data)
    ? data
    : (isRecord(data) && Array.isArray(data.shipping_methods) ? data.shipping_methods : null)

  if (!list) {
    throw new Error('Unable to load shipping methods.')
  }

  return list
    .filter(isRecord)
    .map(item => {
      const price = Number(item.price)
      const originalPrice = item.original_price !== undefined && item.original_price !== null
        ? Number(item.original_price)
        : undefined
      const freeAbove = item.free_above !== undefined && item.free_above !== null
        ? Number(item.free_above)
        : null

      return {
        id: String(item.id ?? ''),
        name: String(item.name ?? item.id ?? 'Shipping'),
        description: typeof item.description === 'string' ? item.description : undefined,
        price: Number.isFinite(price) ? price : 0,
        original_price: originalPrice !== undefined && Number.isFinite(originalPrice) ? originalPrice : undefined,
        is_free: Boolean(item.is_free) || price === 0,
        free_above: freeAbove !== null && Number.isFinite(freeAbove) ? freeAbove : null,
        delivery_estimate: typeof item.delivery_estimate === 'string' ? item.delivery_estimate : undefined
      }
    })
    .filter(method => method.id !== '')
}

/**
 * Derives paid-order refund eligibility (within 24 hours of payment) and current refund status.
 */
export function getOrderRefundState(order: Record<string, any> | null | undefined, nowMs = Date.now()): OrderRefundState {
  if (!order) {
    return {
      isPaid: false,
      paidAt: null,
      withinWindow: null,
      existingRefund: null,
      canRequest: false,
      windowMessage: ''
    }
  }

  const paymentStatus = String(order.payment?.status || '').toLowerCase()
  const isPaid = Boolean(
    order.is_paid
    || order.paid_at
    || order.payment?.paid_at
    || paymentStatus === 'paid'
    || paymentStatus === 'success'
    || paymentStatus === 'succeeded'
  )

  const paidAt = typeof order.paid_at === 'string' && order.paid_at
    ? order.paid_at
    : (typeof order.payment?.paid_at === 'string' && order.payment.paid_at ? order.payment.paid_at : null)

  let withinWindow: boolean | null = null
  if (paidAt) {
    const paidMs = Date.parse(paidAt)
    if (!Number.isNaN(paidMs)) {
      withinWindow = (nowMs - paidMs) <= REFUND_WINDOW_MS
    }
  }

  const rawRefund = isRecord(order.refund)
    ? order.refund
    : (Array.isArray(order.refunds) && isRecord(order.refunds[0]) ? order.refunds[0] : null)

  let existingRefund: OrderRefundInfo | null = null
  if (rawRefund) {
    existingRefund = {
      status: String(rawRefund.status || order.refund_status || 'pending').toLowerCase(),
      reason: typeof rawRefund.reason === 'string' ? rawRefund.reason : (typeof order.refund_reason === 'string' ? order.refund_reason : null),
      rejectionReason: typeof rawRefund.rejection_reason === 'string'
        ? rawRefund.rejection_reason
        : (typeof rawRefund.admin_notes === 'string' ? rawRefund.admin_notes : null),
      amount: rawRefund.amount !== undefined && rawRefund.amount !== null ? (rawRefund.amount as number | string) : null,
      createdAt: typeof rawRefund.created_at === 'string' ? rawRefund.created_at : null
    }
  } else if (typeof order.refund_status === 'string' && order.refund_status) {
    existingRefund = {
      status: order.refund_status.toLowerCase(),
      reason: typeof order.refund_reason === 'string' ? order.refund_reason : null,
      rejectionReason: typeof order.refund_rejection_reason === 'string' ? order.refund_rejection_reason : null,
      amount: null,
      createdAt: null
    }
  }

  const orderStatus = String(order.status || '').toLowerCase()
  let canRequest = false
  if (isPaid && orderStatus !== 'cancelled' && !existingRefund) {
    if (typeof order.can_request_refund === 'boolean') {
      canRequest = order.can_request_refund
    } else if (withinWindow !== false) {
      canRequest = true
    }
  }

  let windowMessage = ''
  if (isPaid && !existingRefund) {
    if (withinWindow === false || order.can_request_refund === false) {
      windowMessage = 'The 24-hour post-payment refund window has expired.'
    } else if (orderStatus !== 'cancelled') {
      windowMessage = 'Paid orders are eligible for a refund request within 24 hours of payment.'
    }
  }

  return {
    isPaid,
    paidAt,
    withinWindow,
    existingRefund,
    canRequest,
    windowMessage
  }
}
