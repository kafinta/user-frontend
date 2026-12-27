import { afterEach, describe, expect, it, vi } from 'vitest'
import { useCustomFetch } from '../../app/composables/useCustomFetch'
import { useOrdersApi } from '../../app/composables/useOrdersApi'
import { getOrderRefundState, normalizeOrdersPage, normalizeShippingMethods } from '../../app/utils/orders'

vi.mock('../../app/composables/useCustomFetch', () => ({
  useCustomFetch: vi.fn()
}))

vi.mock('../../app/utils/toastify', () => ({
  useAppToast: () => ({
    success: vi.fn(),
    error: vi.fn()
  })
}))

describe('orders helpers and composable', () => {
  afterEach(() => {
    vi.clearAllMocks()
  })

  it('normalizes paginated buyer/seller orders and legacy array responses', () => {
    expect(normalizeOrdersPage({
      success: true,
      data: {
        orders: [{ id: 1, order_number: 'ORD-1', status: 'processing' }],
        pagination: {
          current_page: 2,
          last_page: 4,
          per_page: 15,
          total: 52,
          has_more_pages: true
        }
      }
    })).toEqual({
      orders: [{ id: 1, order_number: 'ORD-1', status: 'processing' }],
      pagination: {
        current_page: 2,
        last_page: 4,
        per_page: 15,
        total: 52,
        has_more_pages: true
      }
    })

    expect(normalizeOrdersPage({
      data: [{ id: 9, status: 'pending' }]
    })).toEqual({
      orders: [{ id: 9, status: 'pending' }],
      pagination: null
    })
  })

  it('normalizes shipping methods returned by checkout API', () => {
    expect(normalizeShippingMethods({
      status: 'success',
      data: [
        {
          id: 'standard',
          name: 'Standard Delivery',
          description: 'Delivery in 3–5 business days',
          price: '1500',
          original_price: 1500,
          is_free: false,
          free_above: 50000,
          delivery_estimate: '3–5 business days'
        }
      ]
    })).toEqual([
      {
        id: 'standard',
        name: 'Standard Delivery',
        description: 'Delivery in 3–5 business days',
        price: 1500,
        original_price: 1500,
        is_free: false,
        free_above: 50000,
        delivery_estimate: '3–5 business days'
      }
    ])
  })

  it('evaluates 24-hour paid-order refund eligibility and existing refund status', () => {
    const now = Date.parse('2026-12-21T12:00:00Z')

    expect(getOrderRefundState({ id: 1, status: 'pending', is_paid: false }, now).canRequest).toBe(false)

    const eligible = getOrderRefundState({
      id: 2,
      status: 'processing',
      is_paid: true,
      paid_at: '2026-12-21T02:00:00Z'
    }, now)
    expect(eligible.canRequest).toBe(true)
    expect(eligible.withinWindow).toBe(true)

    const expired = getOrderRefundState({
      id: 3,
      status: 'delivered',
      is_paid: true,
      paid_at: '2026-12-19T10:00:00Z'
    }, now)
    expect(expired.canRequest).toBe(false)
    expect(expired.withinWindow).toBe(false)

    const existing = getOrderRefundState({
      id: 4,
      status: 'processing',
      is_paid: true,
      paid_at: '2026-12-21T06:00:00Z',
      refund: {
        status: 'pending',
        reason: 'Damaged item'
      }
    }, now)
    expect(existing.canRequest).toBe(false)
    expect(existing.existingRefund).toEqual({
      status: 'pending',
      reason: 'Damaged item',
      rejectionReason: null,
      amount: null,
      createdAt: null
    })
  })

  it('calls shipping-methods, paginated buyer/seller order routes, and refund endpoints', async () => {
    vi.mocked(useCustomFetch)
      .mockResolvedValueOnce({ data: [{ id: 'express', name: 'Express', price: 3500 }] } as never)
      .mockResolvedValueOnce({
        data: {
          orders: [],
          pagination: { current_page: 2, last_page: 3, per_page: 15, total: 35, has_more_pages: true }
        }
      } as never)
      .mockResolvedValueOnce({
        data: {
          orders: [],
          pagination: { current_page: 1, last_page: 1, per_page: 15, total: 0, has_more_pages: false }
        }
      } as never)
      .mockResolvedValueOnce({ status: 'success' } as never)
      .mockResolvedValueOnce({ status: 'success' } as never)

    const ordersApi = useOrdersApi()
    await ordersApi.getShippingMethods()
    await ordersApi.getOrdersPage({ page: 2, per_page: 15, status: 'shipped' })
    await ordersApi.getSellerOrdersPage({ page: 1, per_page: 15, status: 'all' })
    await ordersApi.updateSellerOrderStatus(12, 'shipped')
    await ordersApi.requestOrderRefund('ORD-123', 'Wrong colour shipped')

    expect(useCustomFetch).toHaveBeenNthCalledWith(1, '/api/checkout/shipping-methods', { method: 'GET' })
    expect(useCustomFetch).toHaveBeenNthCalledWith(2, '/api/orders', {
      method: 'GET',
      params: { page: 2, per_page: 15, status: 'shipped' }
    })
    expect(useCustomFetch).toHaveBeenNthCalledWith(3, '/api/seller/orders', {
      method: 'GET',
      params: { page: 1, per_page: 15 }
    })
    expect(useCustomFetch).toHaveBeenNthCalledWith(4, '/api/seller/orders/12/status', {
      method: 'PUT',
      body: { status: 'shipped' }
    })
    expect(useCustomFetch).toHaveBeenNthCalledWith(5, '/api/orders/ORD-123/refund', {
      method: 'POST',
      body: { reason: 'Wrong colour shipped' }
    })
  })
})
