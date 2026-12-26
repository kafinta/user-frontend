import { afterEach, describe, expect, it, vi } from 'vitest'
import { useCustomFetch } from '../../app/composables/useCustomFetch'
import { useEarningsApi } from '../../app/composables/useEarningsApi'
import {
  normalizeEarningsPage,
  normalizeEarningsSummary,
  normalizePayoutsPage
} from '../../app/utils/earnings'

vi.mock('../../app/composables/useCustomFetch', () => ({
  useCustomFetch: vi.fn()
}))

vi.mock('../../app/utils/toastify', () => ({
  useAppToast: () => ({
    success: vi.fn(),
    error: vi.fn()
  })
}))

describe('seller earnings and payouts', () => {
  afterEach(() => {
    vi.clearAllMocks()
  })

  it('normalizes summary metrics', () => {
    expect(normalizeEarningsSummary({
      status: 'success',
      data: {
        available: '45000.50',
        pending: 12000,
        processing_payouts: 5000,
        paid_out: '150000',
        total_gross: 235556.11,
        total_fees: 23555.61,
        total_net: 212000.5
      }
    })).toEqual({
      available: 45000.5,
      pending: 12000,
      processing_payouts: 5000,
      paid_out: 150000,
      total_gross: 235556.11,
      total_fees: 23555.61,
      total_net: 212000.5
    })
  })

  it('normalizes paginated earnings and payout history lists', () => {
    expect(normalizeEarningsPage({
      data: {
        earnings: [
          {
            id: 10,
            order: { order_number: 'ORD-77' },
            gross_amount: '25000',
            platform_fee: '2500',
            net_amount: '22500',
            status: 'available',
            created_at: '2026-12-20T10:00:00Z'
          }
        ],
        pagination: {
          current_page: 1,
          last_page: 2,
          per_page: 15,
          total: 18,
          has_more_pages: true
        }
      }
    })).toEqual({
      items: [
        expect.objectContaining({
          id: 10,
          order_number: 'ORD-77',
          gross_amount: 25000,
          platform_fee: 2500,
          net_amount: 22500,
          status: 'available'
        })
      ],
      pagination: {
        current_page: 1,
        last_page: 2,
        per_page: 15,
        total: 18,
        has_more_pages: true
      }
    })

    expect(normalizePayoutsPage({
      data: {
        payouts: [
          {
            id: 3,
            reference: 'PAYOUT-003',
            amount: '40000',
            status: 'processing',
            bank_name: 'GTBank'
          }
        ],
        pagination: {
          current_page: 1,
          last_page: 1,
          per_page: 15,
          total: 1,
          has_more_pages: false
        }
      }
    })).toEqual({
      items: [
        expect.objectContaining({
          id: 3,
          reference: 'PAYOUT-003',
          amount: 40000,
          status: 'processing',
          bank_name: 'GTBank'
        })
      ],
      pagination: {
        current_page: 1,
        last_page: 1,
        per_page: 15,
        total: 1,
        has_more_pages: false
      }
    })
  })

  it('calls seller earnings summary, ledgers, and payout creation endpoints', async () => {
    vi.mocked(useCustomFetch)
      .mockResolvedValueOnce({ data: { available: 10000, pending: 0, processing_payouts: 0, paid_out: 0, total_gross: 10000, total_fees: 0, total_net: 10000 } } as never)
      .mockResolvedValueOnce({ data: { earnings: [], pagination: { current_page: 2, last_page: 2, per_page: 15, total: 20 } } } as never)
      .mockResolvedValueOnce({ data: { payouts: [], pagination: { current_page: 1, last_page: 1, per_page: 15, total: 1 } } } as never)
      .mockResolvedValueOnce({ status: 'success' } as never)
      .mockResolvedValueOnce({ status: 'success' } as never)

    const earningsApi = useEarningsApi()
    await earningsApi.getSummary()
    await earningsApi.getEarningsPage({ page: 2, per_page: 15 })
    await earningsApi.getPayoutsPage({ page: 1, per_page: 15 })
    await earningsApi.requestPayout()
    await earningsApi.requestPayout(5000)

    expect(useCustomFetch).toHaveBeenNthCalledWith(1, '/api/seller/earnings/summary', { method: 'GET' })
    expect(useCustomFetch).toHaveBeenNthCalledWith(2, '/api/seller/earnings', {
      method: 'GET',
      params: { page: 2, per_page: 15 }
    })
    expect(useCustomFetch).toHaveBeenNthCalledWith(3, '/api/seller/payouts', {
      method: 'GET',
      params: { page: 1, per_page: 15 }
    })
    expect(useCustomFetch).toHaveBeenNthCalledWith(4, '/api/seller/payouts', {
      method: 'POST',
      body: {}
    })
    expect(useCustomFetch).toHaveBeenNthCalledWith(5, '/api/seller/payouts', {
      method: 'POST',
      body: { amount: 5000 }
    })
  })
})
