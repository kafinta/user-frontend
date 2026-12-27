import { useCustomFetch } from './useCustomFetch'
import { useAppToast } from '../utils/toastify'
import {
  normalizeEarningsPage,
  normalizeEarningsSummary,
  normalizePayoutsPage,
  type EarningsSummary,
  type PaginatedResult,
  type SellerEarningItem,
  type SellerPayoutItem
} from '../utils/earnings'

export interface SellerLedgerQuery {
  page?: number
  per_page?: number
  status?: string
}

function buildLedgerQuery(params: SellerLedgerQuery = {}): Record<string, string | number> {
  const query: Record<string, string | number> = {}
  if (params.page && params.page > 0) query.page = params.page
  if (params.per_page && params.per_page > 0) query.per_page = params.per_page
  if (params.status && params.status !== 'all') query.status = params.status
  return query
}

export function useEarningsApi() {
  const toast = useAppToast()

  async function getSummary(): Promise<EarningsSummary> {
    const response = await useCustomFetch<any>('/api/seller/earnings/summary', {
      method: 'GET'
    })
    return normalizeEarningsSummary(response)
  }

  async function getEarningsPage(params: SellerLedgerQuery = {}): Promise<PaginatedResult<SellerEarningItem>> {
    const response = await useCustomFetch<any>('/api/seller/earnings', {
      method: 'GET',
      params: buildLedgerQuery(params)
    })
    return normalizeEarningsPage(response)
  }

  async function getPayoutsPage(params: SellerLedgerQuery = {}): Promise<PaginatedResult<SellerPayoutItem>> {
    const response = await useCustomFetch<any>('/api/seller/payouts', {
      method: 'GET',
      params: buildLedgerQuery(params)
    })
    return normalizePayoutsPage(response)
  }

  async function requestPayout(amount?: number) {
    const body = typeof amount === 'number' && Number.isFinite(amount) && amount > 0
      ? { amount }
      : {}

    const response = await useCustomFetch<any>('/api/seller/payouts', {
      method: 'POST',
      body
    })
    toast.success(response?.message || 'Payout request submitted')
    return response
  }

  return {
    getSummary,
    getEarningsPage,
    getPayoutsPage,
    requestPayout
  }
}
