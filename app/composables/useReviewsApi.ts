import { useCustomFetch } from './useCustomFetch'
import { useAppToast } from '../utils/toastify'
import {
  normalizeReviewsResponse,
  type ProductReview,
  type ReviewsPagination
} from '../utils/reviews'

export interface UpdateReviewPayload {
  value_for_money?: number
  true_to_description?: number
  product_quality?: number
  shipping?: number
  comment?: string | null
}

export function useReviewsApi() {
  const toast = useAppToast()

  async function fetchProductReviews(
    productId: number | string,
    page = 1
  ): Promise<{ reviews: ProductReview[]; pagination: ReviewsPagination | null }> {
    const response = await useCustomFetch<any>(`/api/products/${productId}/reviews`, {
      method: 'GET',
      params: { page }
    })
    return normalizeReviewsResponse(response)
  }

  async function updateReview(reviewId: number | string, payload: UpdateReviewPayload) {
    const response = await useCustomFetch<any>(`/api/reviews/${reviewId}`, {
      method: 'PATCH',
      body: payload
    })
    toast.success(response?.message || 'Review updated')
    return response
  }

  async function deleteReview(reviewId: number | string) {
    const response = await useCustomFetch<any>(`/api/reviews/${reviewId}`, {
      method: 'DELETE'
    })
    toast.success(response?.message || 'Review deleted')
    return response
  }

  async function replyToReview(reviewId: number | string, comment: string) {
    const response = await useCustomFetch<any>(`/api/reviews/${reviewId}/reply`, {
      method: 'POST',
      body: { comment }
    })
    toast.success(response?.message || 'Reply posted')
    return response
  }

  async function flagReview(reviewId: number | string, reason: string) {
    const response = await useCustomFetch<any>(`/api/reviews/${reviewId}/flag`, {
      method: 'POST',
      body: { reason }
    })
    toast.success(response?.message || 'Review flagged for moderation')
    return response
  }

  async function voteHelpful(reviewId: number | string, vote: 'up' | 'down') {
    const response = await useCustomFetch<any>(`/api/reviews/${reviewId}/helpful`, {
      method: 'POST',
      body: { vote }
    })
    toast.success(response?.message || 'Vote recorded')
    return response
  }

  return {
    fetchProductReviews,
    updateReview,
    deleteReview,
    replyToReview,
    flagReview,
    voteHelpful
  }
}
