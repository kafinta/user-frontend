export interface EarningsSummary {
  available: number
  pending: number
  processing_payouts: number
  paid_out: number
  total_gross: number
  total_fees: number
  total_net: number
}

export interface EarningsPagination {
  current_page: number
  last_page: number
  per_page: number
  total: number
  has_more_pages: boolean
}

export interface SellerEarningItem {
  id: number | string
  order_number?: string
  order_id?: number | string
  product_name?: string
  gross_amount: number
  platform_fee: number
  net_amount: number
  status: string
  created_at?: string
  available_at?: string | null
  [key: string]: any
}

export interface SellerPayoutItem {
  id: number | string
  reference?: string
  amount: number
  status: string
  bank_name?: string
  account_number?: string
  failure_reason?: string | null
  created_at?: string
  processed_at?: string | null
  completed_at?: string | null
  [key: string]: any
}

export interface PaginatedResult<T> {
  items: T[]
  pagination: EarningsPagination | null
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function unwrapPayload(response: unknown): unknown {
  let payload: unknown = response

  for (let depth = 0; depth < 2; depth += 1) {
    if (!isRecord(payload) || !('data' in payload) || payload.data === undefined || payload.data === null) {
      break
    }
    if (
      'available' in payload
      || 'earnings' in payload
      || 'payouts' in payload
      || 'pagination' in payload
    ) {
      break
    }
    payload = payload.data
  }

  return payload
}

function toNumber(value: unknown, fallback = 0): number {
  const num = typeof value === 'string' && value.trim() !== '' ? Number(value) : Number(value)
  return Number.isFinite(num) ? num : fallback
}

function normalizePagination(raw: unknown, fallbackCount: number): EarningsPagination | null {
  if (!isRecord(raw)) return null

  const currentPage = Math.max(1, toNumber(raw.current_page, 1))
  const lastPage = Math.max(1, toNumber(raw.last_page, 1))
  const perPage = Math.max(1, toNumber(raw.per_page, Math.max(fallbackCount, 15)))
  const total = toNumber(raw.total, fallbackCount)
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
 * Normalizes GET /api/seller/earnings/summary responses.
 */
export function normalizeEarningsSummary(response: unknown): EarningsSummary {
  const payload = unwrapPayload(response)
  if (!isRecord(payload)) {
    throw new Error('Unable to load earnings summary.')
  }

  const summary = isRecord(payload.summary) ? payload.summary : payload

  return {
    available: toNumber(summary.available, 0),
    pending: toNumber(summary.pending, 0),
    processing_payouts: toNumber(summary.processing_payouts, 0),
    paid_out: toNumber(summary.paid_out, 0),
    total_gross: toNumber(summary.total_gross, 0),
    total_fees: toNumber(summary.total_fees, 0),
    total_net: toNumber(summary.total_net, 0)
  }
}

function extractListAndPagination(
  response: unknown,
  primaryKey: 'earnings' | 'payouts',
  fallbackError: string
): { rawItems: Record<string, unknown>[]; pagination: EarningsPagination | null } {
  const payload = unwrapPayload(response)

  if (Array.isArray(payload)) {
    return {
      rawItems: payload.filter(isRecord),
      pagination: null
    }
  }

  if (!isRecord(payload)) {
    throw new Error(fallbackError)
  }

  const rawList = Array.isArray(payload[primaryKey])
    ? payload[primaryKey]
    : (Array.isArray(payload.items)
      ? payload.items
      : (Array.isArray(payload.data) ? payload.data : null))

  if (!rawList) {
    const message = typeof payload.message === 'string' ? payload.message : fallbackError
    throw new Error(message)
  }

  const rawItems = rawList.filter(isRecord)
  const rawPagination = isRecord(payload.pagination)
    ? payload.pagination
    : (isRecord(payload.meta) ? payload.meta : (
      'current_page' in payload ? payload : null
    ))

  return {
    rawItems,
    pagination: normalizePagination(rawPagination, rawItems.length)
  }
}

/**
 * Normalizes paginated GET /api/seller/earnings responses.
 */
export function normalizeEarningsPage(response: unknown): PaginatedResult<SellerEarningItem> {
  const { rawItems, pagination } = extractListAndPagination(
    response,
    'earnings',
    'Unable to load earnings history.'
  )

  const items: SellerEarningItem[] = rawItems.map((item, index) => {
    const order = isRecord(item.order) ? item.order : null
    const orderItem = isRecord(item.order_item) ? item.order_item : null
    const product = isRecord(item.product)
      ? item.product
      : (orderItem && isRecord(orderItem.product) ? orderItem.product : null)

    return {
      ...item,
      id: (item.id as number | string | undefined) ?? index + 1,
      order_number: typeof item.order_number === 'string'
        ? item.order_number
        : (typeof order?.order_number === 'string' ? order.order_number : undefined),
      order_id: (item.order_id as number | string | undefined) ?? (order?.id as number | string | undefined),
      product_name: typeof item.product_name === 'string'
        ? item.product_name
        : (typeof product?.name === 'string' ? product.name : undefined),
      gross_amount: toNumber(item.gross_amount ?? item.gross ?? item.amount, 0),
      platform_fee: toNumber(item.platform_fee ?? item.fee ?? item.commission, 0),
      net_amount: toNumber(item.net_amount ?? item.net ?? item.seller_amount, 0),
      status: String(item.status || 'pending').toLowerCase(),
      created_at: typeof item.created_at === 'string' ? item.created_at : undefined,
      available_at: typeof item.available_at === 'string' ? item.available_at : null
    }
  })

  return { items, pagination }
}

/**
 * Normalizes paginated GET /api/seller/payouts responses.
 */
export function normalizePayoutsPage(response: unknown): PaginatedResult<SellerPayoutItem> {
  const { rawItems, pagination } = extractListAndPagination(
    response,
    'payouts',
    'Unable to load payout history.'
  )

  const items: SellerPayoutItem[] = rawItems.map((item, index) => ({
    ...item,
    id: (item.id as number | string | undefined) ?? index + 1,
    reference: typeof item.reference === 'string'
      ? item.reference
      : (typeof item.payout_reference === 'string' ? item.payout_reference : undefined),
    amount: toNumber(item.amount ?? item.net_amount, 0),
    status: String(item.status || 'pending').toLowerCase(),
    bank_name: typeof item.bank_name === 'string' ? item.bank_name : undefined,
    account_number: typeof item.account_number === 'string'
      ? item.account_number
      : (typeof item.bank_account_number === 'string' ? item.bank_account_number : undefined),
    failure_reason: typeof item.failure_reason === 'string'
      ? item.failure_reason
      : (typeof item.notes === 'string' ? item.notes : null),
    created_at: typeof item.created_at === 'string' ? item.created_at : undefined,
    processed_at: typeof item.processed_at === 'string' ? item.processed_at : null,
    completed_at: typeof item.completed_at === 'string' ? item.completed_at : null
  }))

  return { items, pagination }
}
