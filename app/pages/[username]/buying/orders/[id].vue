<template>
  <LayoutsDashboard mode="buyer" page-title="Order Details">
    <div class="mb-8">
      <NuxtLink :to="{ name: 'username-buying-orders', params: { username } }" class="inline-flex items-center gap-1.5 text-sm text-brand hover:underline">
        <UiIcon name="arrow-left" size="xs" />
        Back to orders
      </NuxtLink>
      <div class="mt-3 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <UiTypographyH2>Order #{{ order?.order_number || order?.id || route.params.id }}</UiTypographyH2>
        <UiBadge v-if="order" :severity="statusSeverity(order.status)" size="large" class="w-fit capitalize">
          {{ order.status }}
        </UiBadge>
      </div>
    </div>

    <div v-if="error" class="mb-6">
      <UiResponse
        status="error"
        title="Unable to load order"
        :description="error"
        action-label="Try again"
        @action="loadOrder"
      />
    </div>

    <div v-else-if="isLoading" class="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]" aria-label="Loading order details">
      <div class="space-y-4">
        <UiSkeleton height="5rem" />
        <UiSkeleton height="5rem" />
      </div>
      <UiSkeleton height="14rem" />
    </div>

    <div v-else-if="order" class="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div class="space-y-8">
        <!-- Items -->
        <section class="divide-y divide-ui-border border-y border-ui-border">
          <div v-for="item in order.items || []" :key="item.id" class="flex items-start justify-between gap-4 py-5">
            <div class="min-w-0 flex-1">
              <p class="font-medium text-content">{{ item.product?.name || item.name || 'Product' }}</p>
              <p v-if="item.variant?.name" class="mt-0.5 text-xs text-content-muted">Variant: {{ item.variant.name }}</p>
              <p class="mt-1 text-sm text-content-muted">Quantity: {{ item.quantity }}</p>
            </div>
            <span class="whitespace-nowrap font-medium text-content">
              ₦{{ formatPrice(item.total || item.subtotal || (Number(item.price) || 0) * (Number(item.quantity) || 1)) }}
            </span>
          </div>
        </section>

        <!-- Paid-Order Refund Section -->
        <section v-if="refundState.isPaid || refundState.existingRefund" class="rounded-ui border border-ui-border bg-surface p-5">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <UiTypographyH3>Refund status</UiTypographyH3>
              <p v-if="refundState.windowMessage" class="mt-1 text-xs text-content-muted">
                {{ refundState.windowMessage }}
              </p>
            </div>
            <UiBadge
              v-if="refundState.existingRefund"
              :severity="refundSeverity(refundState.existingRefund.status)"
              size="normal"
              class="capitalize"
            >
              {{ refundState.existingRefund.status }}
            </UiBadge>
          </div>

          <!-- Existing refund details -->
          <div v-if="refundState.existingRefund" class="mt-4 space-y-2 rounded-ui border border-ui-border bg-surface-muted p-4 text-sm">
            <p v-if="refundState.existingRefund.reason" class="text-content">
              <span class="font-medium text-content-muted">Reason submitted:</span>
              {{ refundState.existingRefund.reason }}
            </p>
            <p v-if="refundState.existingRefund.amount !== null" class="text-content">
              <span class="font-medium text-content-muted">Amount:</span>
              ₦{{ formatPrice(refundState.existingRefund.amount) }}
            </p>
            <p v-if="refundState.existingRefund.rejectionReason" class="text-status-danger">
              <span class="font-medium">Review note:</span>
              {{ refundState.existingRefund.rejectionReason }}
            </p>
          </div>

          <!-- Eligible refund request form -->
          <form v-else-if="refundState.canRequest" class="mt-4 space-y-4" @submit.prevent="submitRefundRequest">
            <div v-if="refundError" class="rounded-ui border border-status-danger/30 bg-status-danger/10 p-3 text-sm text-status-danger" role="alert">
              {{ refundError }}
            </div>
            <FormTextarea
              v-model:inputValue="refundReason"
              label="Reason for refund request"
              :error="refundFieldError"
              :disabled="isSubmittingRefund"
              :rows="3"
            />
            <div class="flex flex-wrap items-center gap-3">
              <UiButton
                type="submit"
                variant="outline"
                size="sm"
                :loading="isSubmittingRefund"
                loading-text="Submitting..."
              >
                Request refund
              </UiButton>
            </div>
          </form>
        </section>
      </div>

      <!-- Order Summary & Cancellation -->
      <aside class="h-fit rounded-ui border border-ui-border bg-surface-muted p-5">
        <UiTypographyH3 class="mb-5">Order summary</UiTypographyH3>
        <div class="space-y-3 text-sm">
          <div class="flex justify-between">
            <span class="text-content-muted">Subtotal</span>
            <span class="text-content">₦{{ formatPrice(order.subtotal) }}</span>
          </div>
          <div v-if="order.shipping !== undefined && order.shipping !== null" class="flex justify-between">
            <span class="text-content-muted">Shipping</span>
            <span class="text-content">₦{{ formatPrice(order.shipping) }}</span>
          </div>
          <div v-if="order.tax !== undefined && order.tax !== null" class="flex justify-between">
            <span class="text-content-muted">Tax</span>
            <span class="text-content">₦{{ formatPrice(order.tax) }}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-content-muted">Payment</span>
            <span class="text-content">{{ refundState.isPaid ? 'Paid' : 'Pending' }}</span>
          </div>
          <div class="flex justify-between border-t border-ui-border pt-3 font-semibold">
            <span class="text-content">Total</span>
            <span class="text-brand">₦{{ formatPrice(order.total) }}</span>
          </div>
        </div>

        <!-- Pending unpaid cancellation -->
        <div v-if="order.status === 'pending' && !refundState.isPaid" class="mt-6 border-t border-ui-border pt-5">
          <div v-if="!showCancelConfirm">
            <UiButton type="button" variant="danger" size="sm" class="w-full" @click="showCancelConfirm = true">
              Cancel order
            </UiButton>
          </div>
          <div v-else class="space-y-3 rounded-ui border border-status-danger/30 bg-status-danger/10 p-3">
            <p class="text-xs font-medium text-status-danger">Are you sure you want to cancel this order?</p>
            <div class="flex gap-2">
              <UiButton type="button" variant="ghost" size="sm" class="flex-1" :disabled="isCancelling" @click="showCancelConfirm = false">
                Keep order
              </UiButton>
              <UiButton type="button" variant="danger" size="sm" class="flex-1" :loading="isCancelling" loading-text="Cancelling..." @click="cancel">
                Confirm cancel
              </UiButton>
            </div>
          </div>
        </div>
      </aside>
    </div>
  </LayoutsDashboard>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useOrdersApi, type Order } from '~/composables/useOrdersApi'
import { getOrderRefundState } from '~/utils/orders'

definePageMeta({
  middleware: ['auth'],
  requiresAuth: true,
  requiresVerification: true
})

const route = useRoute()
const { getOrder, cancelOrder, requestOrderRefund } = useOrdersApi()
const username = String(route.params.username)
const order = ref<Order | null>(null)
const isLoading = ref(true)
const error = ref('')
const showCancelConfirm = ref(false)
const isCancelling = ref(false)

const refundReason = ref('')
const refundFieldError = ref('')
const refundError = ref('')
const isSubmittingRefund = ref(false)

const refundState = computed(() => getOrderRefundState(order.value))

function formatPrice(price: number | string | undefined) {
  return new Intl.NumberFormat('en-NG').format(Number(price) || 0)
}

function statusSeverity(status: string): 'success' | 'danger' | 'warning' | 'info' | 'secondary' {
  switch (String(status).toLowerCase()) {
    case 'delivered':
      return 'success'
    case 'cancelled':
      return 'danger'
    case 'shipped':
    case 'processing':
      return 'info'
    case 'pending':
      return 'warning'
    default:
      return 'secondary'
  }
}

function refundSeverity(status: string): 'success' | 'danger' | 'warning' | 'info' | 'secondary' {
  switch (String(status).toLowerCase()) {
    case 'approved':
    case 'completed':
    case 'refunded':
      return 'success'
    case 'rejected':
    case 'failed':
      return 'danger'
    case 'pending':
    case 'processing':
      return 'warning'
    default:
      return 'info'
  }
}

async function loadOrder() {
  isLoading.value = true
  error.value = ''
  try {
    order.value = await getOrder(String(route.params.id))
  } catch (err: any) {
    error.value = err?.data?.message || err?.message || 'Unable to load this order.'
  } finally {
    isLoading.value = false
  }
}

async function cancel() {
  const orderNumber = String(order.value?.order_number || order.value?.id || '')
  if (!orderNumber || isCancelling.value) return
  isCancelling.value = true
  try {
    await cancelOrder(orderNumber)
    showCancelConfirm.value = false
    order.value = await getOrder(orderNumber)
  } catch (err: any) {
    error.value = err?.data?.message || err?.message || 'Unable to cancel this order.'
  } finally {
    isCancelling.value = false
  }
}

async function submitRefundRequest() {
  refundFieldError.value = ''
  refundError.value = ''

  const trimmedReason = refundReason.value.trim()
  if (!trimmedReason) {
    refundFieldError.value = 'Please describe why you are requesting a refund.'
    return
  }

  const orderNumber = String(order.value?.order_number || order.value?.id || '')
  if (!orderNumber || isSubmittingRefund.value) return

  isSubmittingRefund.value = true
  try {
    await requestOrderRefund(orderNumber, trimmedReason)
    refundReason.value = ''
    order.value = await getOrder(orderNumber)
  } catch (err: any) {
    refundError.value = err?.data?.message || err?.message || 'Unable to submit refund request.'
  } finally {
    isSubmittingRefund.value = false
  }
}

onMounted(loadOrder)
</script>
