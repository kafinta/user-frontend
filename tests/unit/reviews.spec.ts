import { afterEach, describe, expect, it, vi } from 'vitest'
import { useCustomFetch } from '../../app/composables/useCustomFetch'
import { useReviewsApi } from '../../app/composables/useReviewsApi'
import {
  canEditOrDeleteReview,
  canFlagReview,
  canReplyToReview,
  normalizeReviewsResponse
} from '../../app/utils/reviews'

vi.mock('../../app/composables/useCustomFetch', () => ({
  useCustomFetch: vi.fn()
}))

vi.mock('../../app/utils/toastify', () => ({
  useAppToast: () => ({
    success: vi.fn(),
    error: vi.fn()
  })
}))

describe('reviews helpers and composable', () => {
  afterEach(() => {
    vi.clearAllMocks()
  })

  it('unwraps raw and data-wrapped review payloads', () => {
    expect(normalizeReviewsResponse({
      reviews: [{ id: 14, comment: 'Solid oak finish', verified_purchase: true, helpful_votes: 3 }],
      pagination: { current_page: 1, last_page: 2, per_page: 10, total: 15 }
    })).toEqual({
      reviews: [{ id: 14, comment: 'Solid oak finish', verified_purchase: true, helpful_votes: 3 }],
      pagination: {
        current_page: 1,
        last_page: 2,
        per_page: 10,
        total: 15,
        has_more_pages: true
      }
    })
  })

  it('enforces author, seller, and admin review action permissions', () => {
    const review = { id: 1, user: { id: 8 } }
    const product = { id: 5, user: { id: 20 } }

    expect(canEditOrDeleteReview(review, { id: 8 }, false)).toBe(true)
    expect(canEditOrDeleteReview(review, { id: 20 }, false)).toBe(false)
    expect(canEditOrDeleteReview(review, { id: 99 }, true)).toBe(true)

    expect(canReplyToReview(review, product, { id: 8 }, false)).toBe(true)
    expect(canReplyToReview(review, product, { id: 20 }, false)).toBe(true)
    expect(canReplyToReview(review, product, { id: 99 }, false)).toBe(false)
    expect(canReplyToReview(review, product, { id: 99 }, true)).toBe(true)

    expect(canFlagReview(review, { id: 8 })).toBe(false)
    expect(canFlagReview(review, { id: 20 })).toBe(true)
    expect(canFlagReview(review, null)).toBe(false)
  })

  it('calls review CRUD, reply, flag, and helpful endpoints', async () => {
    vi.mocked(useCustomFetch)
      .mockResolvedValueOnce({ reviews: [], pagination: { current_page: 1, last_page: 1, per_page: 10, total: 0 } } as never)
      .mockResolvedValueOnce({ id: 14 } as never)
      .mockResolvedValueOnce({ id: 14 } as never)
      .mockResolvedValueOnce({ id: 14 } as never)
      .mockResolvedValueOnce({ id: 14 } as never)
      .mockResolvedValueOnce({ id: 14 } as never)

    const reviewsApi = useReviewsApi()
    await reviewsApi.fetchProductReviews(5, 2)
    await reviewsApi.updateReview(14, { value_for_money: 5, comment: 'Updated' })
    await reviewsApi.replyToReview(14, 'Thank you!')
    await reviewsApi.flagReview(14, 'Spam link')
    await reviewsApi.voteHelpful(14, 'up')
    await reviewsApi.deleteReview(14)

    expect(useCustomFetch).toHaveBeenNthCalledWith(1, '/api/products/5/reviews', {
      method: 'GET',
      params: { page: 2 }
    })
    expect(useCustomFetch).toHaveBeenNthCalledWith(2, '/api/reviews/14', {
      method: 'PATCH',
      body: { value_for_money: 5, comment: 'Updated' }
    })
    expect(useCustomFetch).toHaveBeenNthCalledWith(3, '/api/reviews/14/reply', {
      method: 'POST',
      body: { comment: 'Thank you!' }
    })
    expect(useCustomFetch).toHaveBeenNthCalledWith(4, '/api/reviews/14/flag', {
      method: 'POST',
      body: { reason: 'Spam link' }
    })
    expect(useCustomFetch).toHaveBeenNthCalledWith(5, '/api/reviews/14/helpful', {
      method: 'POST',
      body: { vote: 'up' }
    })
    expect(useCustomFetch).toHaveBeenNthCalledWith(6, '/api/reviews/14', {
      method: 'DELETE'
    })
  })
})
