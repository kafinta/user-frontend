<template>
  <LayoutsDashboard mode="buyer" page-title="Payment Confirmation">
    <div class="mx-auto max-w-xl rounded-ui border border-ui-border bg-surface p-8 text-center sm:p-10">
      <UiIcon v-if="status === 'checking'" name="loader" size="xl" class="mx-auto mb-5 animate-spin text-brand" />
      <UiIcon v-else-if="status === 'success'" name="circle-check" size="xl" class="mx-auto mb-5 text-status-success" />
      <UiIcon v-else name="circle-x" size="xl" class="mx-auto mb-5 text-status-danger" />

      <UiTypographyH2>{{ title }}</UiTypographyH2>
      <UiTypographyP class="mt-3 text-content-muted">{{ message }}</UiTypographyP>

      <div class="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <UiButton
          v-if="status === 'success'"
          variant="primary"
          :to="{ name: 'username-buying-orders', params: { username } }"
        >
          View orders
        </UiButton>
        <UiButton
          v-if="status === 'error' && (reference || orderId)"
          type="button"
          variant="primary"
          @click="checkPayment"
        >
          Check again
        </UiButton>
        <UiButton
          variant="outline"
          :to="{ name: 'username-buying-dashboard', params: { username } }"
        >
          Dashboard
        </UiButton>
      </div>
    </div>
  </LayoutsDashboard>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useCartStore } from '~/stores/cart'
import { useOrdersApi } from '~/composables/useOrdersApi'

definePageMeta({
  middleware: ['auth'],
  requiresAuth: true,
  requiresVerification: true
})

const route = useRoute()
const cartStore = useCartStore()
const { verifyPayment, getOrder } = useOrdersApi()
const username = String(route.params.username)
const reference = String(route.query.reference || '')
const orderId = String(route.query.order || '')
const status = ref<'checking' | 'success' | 'error'>('checking')
const message = ref('We are confirming your payment with the payment provider.')

const title = computed(() =>
  status.value === 'checking'
    ? 'Verifying payment'
    : status.value === 'success'
      ? 'Payment confirmed'
      : 'Payment needs attention'
)

async function checkPayment() {
  if (!reference && !orderId) {
    status.value = 'error'
    message.value = 'No payment reference was provided. Please check your orders or contact support.'
    return
  }
  status.value = 'checking'
  try {
    const result = reference ? await verifyPayment(reference) : await getOrder(orderId)
    const paymentStatus = result?.payment?.status || result?.status
    const paid = result?.is_paid === true || !!result?.paid_at || paymentStatus === 'success' || paymentStatus === 'paid'
    if (paid) {
      cartStore.clearCart()
      status.value = 'success'
      message.value = 'Your order has been paid successfully.'
    } else {
      status.value = 'error'
      message.value = 'The payment is not confirmed yet. If you just paid, wait a moment and check again.'
    }
  } catch (err: any) {
    status.value = 'error'
    message.value = err?.data?.message || err?.message || 'We could not verify the payment yet.'
  }
}

onMounted(checkPayment)
</script>
