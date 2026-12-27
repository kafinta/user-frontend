import { useCustomFetch } from './useCustomFetch'
import { useAppToast } from '../utils/toastify'
import { normalizeCheckoutSummary, type CheckoutSummary } from '../utils/checkout'
import {
  normalizeOrdersPage,
  normalizeShippingMethods,
  type OrdersPagination,
  type PaginatedOrdersResult,
  type ShippingMethod
} from '../utils/orders'

export interface ShippingAddress {
  shipping_name: string
  shipping_address: string
  shipping_city: string
  shipping_state: string
  shipping_postal_code: string
  shipping_country: string
  shipping_phone: string
  shipping_method?: string
  notes?: string
}

export interface OrderQueryParams {
  page?: number
  per_page?: number
  status?: string
}

export interface Order {
  id: number | string
  order_number?: string
  status: string
  total?: number | string
  subtotal?: number | string
  seller_subtotal?: number | string
  created_at?: string
  paid_at?: string | null
  is_paid?: boolean
  can_request_refund?: boolean
  refund?: {
    id?: number | string
    status: string
    reason?: string
    rejection_reason?: string | null
    amount?: number | string
    created_at?: string
  } | null
  refund_status?: string | null
  refund_reason?: string | null
  items?: any[]
  payment?: {
    reference?: string
    status?: string
    paid_at?: string | null
    authorization_url?: string
  }
  [key: string]: any
}

function unwrapData<T>(response: any): T {
  return (response?.data?.data ?? response?.data ?? response) as T
}

function buildOrderQuery(params: OrderQueryParams = {}): Record<string, string | number> {
  const query: Record<string, string | number> = {}
  if (params.page && params.page > 0) query.page = params.page
  if (params.per_page && params.per_page > 0) query.per_page = params.per_page
  if (params.status && params.status !== 'all') query.status = params.status
  return query
}

export function useOrdersApi() {
  const toast = useAppToast()

  async function getShippingMethods(): Promise<ShippingMethod[]> {
    const response = await useCustomFetch<any>('/api/checkout/shipping-methods', {
      method: 'GET'
    })
    return normalizeShippingMethods(response)
  }

  async function calculateCheckout(payload: Partial<ShippingAddress>): Promise<CheckoutSummary> {
    const response = await useCustomFetch<any>('/api/checkout/calculate', {
      method: 'POST',
      body: payload
    })

    if (response?.status !== 'success') {
      throw new Error(response?.message || 'Unable to calculate checkout totals.')
    }

    return normalizeCheckoutSummary(response)
  }

  async function placeOrder(payload: ShippingAddress) {
    return useCustomFetch<any>('/api/checkout/place-order', {
      method: 'POST',
      body: payload
    })
  }

  async function getOrdersPage(params: OrderQueryParams = {}): Promise<PaginatedOrdersResult<Order>> {
    const response = await useCustomFetch<any>('/api/orders', {
      method: 'GET',
      params: buildOrderQuery(params)
    })
    return normalizeOrdersPage<Order>(response)
  }

  async function getSellerOrdersPage(params: OrderQueryParams = {}): Promise<PaginatedOrdersResult<Order>> {
    const response = await useCustomFetch<any>('/api/seller/orders', {
      method: 'GET',
      params: buildOrderQuery(params)
    })
    return normalizeOrdersPage<Order>(response)
  }

  async function getOrders(): Promise<Order[]> {
    const result = await getOrdersPage({ per_page: 100 })
    return result.orders
  }

  async function getSellerOrders(): Promise<Order[]> {
    const result = await getSellerOrdersPage({ per_page: 100 })
    return result.orders
  }

  async function getOrder(orderNumber: string): Promise<Order> {
    const response = await useCustomFetch<any>(`/api/orders/${encodeURIComponent(orderNumber)}`, { method: 'GET' })
    return unwrapData<Order>(response)
  }

  async function verifyPayment(reference: string) {
    const response = await useCustomFetch<any>(`/api/payments/verify?reference=${encodeURIComponent(reference)}`, {
      method: 'GET'
    })
    return unwrapData<any>(response)
  }

  async function cancelOrder(orderNumber: string) {
    const response = await useCustomFetch<any>(`/api/orders/${encodeURIComponent(orderNumber)}/cancel`, {
      method: 'POST'
    })
    toast.success(response?.message || 'Order cancelled')
    return response
  }

  async function requestOrderRefund(orderNumber: string, reason: string) {
    const response = await useCustomFetch<any>(`/api/orders/${encodeURIComponent(orderNumber)}/refund`, {
      method: 'POST',
      body: { reason }
    })
    toast.success(response?.message || 'Refund request submitted')
    return response
  }

  async function updateSellerOrderStatus(orderId: string | number, status: string) {
    return useCustomFetch<any>(`/api/seller/orders/${orderId}/status`, {
      method: 'PUT',
      body: { status }
    })
  }

  return {
    getShippingMethods,
    calculateCheckout,
    placeOrder,
    getOrdersPage,
    getSellerOrdersPage,
    getOrders,
    getSellerOrders,
    getOrder,
    verifyPayment,
    cancelOrder,
    requestOrderRefund,
    updateSellerOrderStatus
  }
}
