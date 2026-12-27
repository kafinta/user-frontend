<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useAuthStore } from '~/stores/auth'
import { useCartStore } from '~/stores/cart'
import { useOrdersApi, type Order } from '~/composables/useOrdersApi'
import { useCartApi } from '~/composables/useCartApi'

definePageMeta({
  middleware: ['auth'],
  requiresAuth: true,
  requiresVerification: true
})

useHead({
  title: 'Buyer Dashboard | Kafinta',
  meta: [
    { name: 'description', content: 'Your buyer dashboard on Kafinta - track orders, manage cart, and discover products' }
  ]
})

const authStore = useAuthStore()
const cartStore = useCartStore()
const { getOrders } = useOrdersApi()
const { fetchCart } = useCartApi()

const orders = ref<Order[]>([])
const isLoadingOrders = ref(true)
const ordersError = ref('')
const username = computed(() => authStore.user?.username || 'user')

const pendingDeliveries = computed(() =>
  orders.value.filter(o => ['pending', 'processing', 'shipped'].includes(String(o.status).toLowerCase())).length
)
const deliveredOrdersCount = computed(() =>
  orders.value.filter(o => String(o.status).toLowerCase() === 'delivered').length
)
const totalSpending = computed(() => {
  const sum = orders.value
    .filter(o => String(o.status).toLowerCase() !== 'cancelled')
    .reduce((acc, o) => acc + (Number(o.total) || 0), 0)
  return new Intl.NumberFormat('en-NG').format(sum)
})

const stats = computed(() => [
  {
    label: 'Delivered Purchases',
    value: deliveredOrdersCount.value,
    icon: 'circle-check' as const
  },
  {
    label: 'Pending Deliveries',
    value: pendingDeliveries.value,
    icon: 'clock' as const
  },
  {
    label: 'Total Spending',
    value: `₦${totalSpending.value}`,
    icon: 'wallet' as const
  },
  {
    label: 'Items in Cart',
    value: cartStore.totalItems || 0,
    icon: 'cart' as const
  }
])

async function loadOrders() {
  isLoadingOrders.value = true
  ordersError.value = ''
  try {
    orders.value = await getOrders()
  } catch (err: any) {
    orders.value = []
    ordersError.value = err?.data?.message || err?.message || 'Unable to load your order summary.'
  } finally {
    isLoadingOrders.value = false
  }
}

onMounted(async () => {
  fetchCart({ suppressAuthError: true }).catch(() => {
    // The cart count degrades to 0 when the request fails; the page itself
    // still renders so order data stays visible.
  })
  await loadOrders()
})
</script>

<template>
  <LayoutsDashboard mode="buyer" page-title="Buyer Dashboard">
    <!-- Header -->
    <div class="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl font-semibold text-content">Welcome back, {{ username }}</h1>
        <p class="mt-1 text-sm text-content-muted">Track your orders, manage your cart, and discover new pieces.</p>
      </div>
      <div class="flex items-center gap-3">
        <UiButton
          variant="outline"
          size="sm"
          :to="{ name: 'username-buying-orders', params: { username } }"
        >
          View Orders
        </UiButton>
        <UiButton
          variant="primary"
          size="sm"
          to="/marketplace"
        >
          Browse Marketplace
          <UiIcon name="arrow-right" size="xs" />
        </UiButton>
      </div>
    </div>

    <!-- KPI Grid -->
    <div v-if="isLoadingOrders" class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Loading account summary">
      <UiSkeleton v-for="n in 4" :key="`buyer-stat-skel-${n}`" height="5.5rem" />
    </div>

    <UiResponse
      v-else-if="ordersError"
      status="error"
      title="We couldn't load your order metrics"
      :description="ordersError"
      action-label="Try again"
      @action="loadOrders"
    />

    <section v-else aria-label="Account summary" class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <div
        v-for="stat in stats"
        :key="stat.label"
        class="flex items-center gap-4 rounded-ui border border-ui-border bg-surface p-5"
      >
        <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-ui bg-brand/15 text-brand">
          <UiIcon :name="stat.icon" size="md" />
        </div>
        <div class="min-w-0">
          <p class="text-xs font-medium text-content-muted">{{ stat.label }}</p>
          <p class="mt-0.5 truncate text-2xl font-semibold text-content">{{ stat.value }}</p>
        </div>
      </div>
    </section>

    <!-- Recommended Products -->
    <section class="mt-10">
      <CarouselsProductShowcase
        title="Products you may like"
        subtitle="Curated picks from across the marketplace."
        tag="Recommended"
        endpoint="/api/products/featured"
        :see-all-url="{ path: '/marketplace/products' }"
      />
    </section>
  </LayoutsDashboard>
</template>
