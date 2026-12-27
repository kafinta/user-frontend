export interface ReviewReply {
  id: number | string
  comment: string
  created_at?: string
  user?: {
    id?: number | string
    username?: string
    name?: string
  } | null
}

export interface ProductReview {
  id: number | string
  user?: {
    id?: number | string
    username?: string
    name?: string
  } | null
  user_id?: number | string
  value_for_money?: number
  true_to_description?: number
  product_quality?: number
  shipping?: number
  overall_rating?: number
  rating?: number
  comment?: string | null
  verified_purchase?: boolean
  helpful_votes?: number
  replies?: ReviewReply[]
  created_at?: string
  status?: string
  [key: string]: any
}

export interface ReviewsPagination {
  current_page: number
  last_page: number
  per_page: number
  total: number
  has_more_pages: boolean
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function getReviewAuthorId(review: ProductReview | null | undefined): string | null {
  const id = review?.user?.id ?? review?.user_id
  return id !== undefined && id !== null && id !== '' ? String(id) : null
}

function getUserId(user: { id?: number | string } | null | undefined): string | null {
  const id = user?.id
  return id !== undefined && id !== null && id !== '' ? String(id) : null
}

function getProductOwnerUserId(product: Record<string, any> | null | undefined): string | null {
  const id = product?.user?.id ?? product?.user_id ?? product?.seller?.user_id
  return id !== undefined && id !== null && id !== '' ? String(id) : null
}

/**
 * Unwraps raw or data-wrapped GET /api/products/{product}/reviews responses.
 */
export function normalizeReviewsResponse(response: unknown): {
  reviews: ProductReview[]
  pagination: ReviewsPagination | null
} {
  if (!isRecord(response)) {
    return { reviews: [], pagination: null }
  }

  const payload = Array.isArray(response.reviews)
    ? response
    : (isRecord(response.data) ? response.data : {})

  const reviews = Array.isArray(payload.reviews) ? (payload.reviews as ProductReview[]) : []
  const rawPag = isRecord(payload.pagination) ? payload.pagination : null

  const pagination: ReviewsPagination | null = rawPag
    ? {
        current_page: Math.max(1, Number(rawPag.current_page) || 1),
        last_page: Math.max(1, Number(rawPag.last_page) || 1),
        per_page: Math.max(1, Number(rawPag.per_page) || 10),
        total: Number.isFinite(Number(rawPag.total)) ? Number(rawPag.total) : reviews.length,
        has_more_pages: typeof rawPag.has_more_pages === 'boolean'
          ? rawPag.has_more_pages
          : (Number(rawPag.current_page) || 1) < (Number(rawPag.last_page) || 1)
      }
    : null

  return { reviews, pagination }
}

export function canEditOrDeleteReview(
  review: ProductReview | null | undefined,
  currentUser: { id?: number | string } | null | undefined,
  isAdmin = false
): boolean {
  if (!review) return false
  if (isAdmin) return true
  const userId = getUserId(currentUser)
  const authorId = getReviewAuthorId(review)
  return Boolean(userId && authorId && userId === authorId)
}

export function canReplyToReview(
  review: ProductReview | null | undefined,
  product: Record<string, any> | null | undefined,
  currentUser: { id?: number | string } | null | undefined,
  isAdmin = false
): boolean {
  if (!review) return false
  if (isAdmin) return true
  const userId = getUserId(currentUser)
  if (!userId) return false
  const authorId = getReviewAuthorId(review)
  const productOwnerId = getProductOwnerUserId(product)
  return (authorId !== null && userId === authorId) || (productOwnerId !== null && userId === productOwnerId)
}

export function canFlagReview(
  review: ProductReview | null | undefined,
  currentUser: { id?: number | string } | null | undefined
): boolean {
  if (!review) return false
  const userId = getUserId(currentUser)
  if (!userId) return false
  const authorId = getReviewAuthorId(review)
  return authorId === null || userId !== authorId
}

export function extractReviewErrorMessage(err: any, fallback: string): string {
  const data = err?.data || {}
  if (data.errors && typeof data.errors === 'object') {
    const first = Object.values(data.errors)[0]
    if (Array.isArray(first) && first[0]) return String(first[0])
    if (first) return String(first)
  }
  return data.message || err?.message || fallback
}
