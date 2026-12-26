<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useOrdersApi, type Order } from '~/composables/useOrdersApi'
import type { OrdersPagination } from '~/utils/orders'

definePageMeta({
  middleware: ['auth'],
  requiresAuth: true,
  requiresVerification: true
})

useHead({
  title: 'My Orders | Kafinta',
  meta: [
    { name: 'description', content: 'View and manage your orders on Kafinta' }
  ]
})

const orderStatuses = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'processing', label: 'Processing' },
  { id: 'shipped', label: 'Shipped' },
  { id: 'delivered', label: 'Delivered' },
  { id: 'cancelled', label: 'Cancelled' }
] as const

const PER_PAGE = 15

const route = useRoute()
const { getOrdersPage } = useOrdersApi()
const username = String(route.params.username)

const activeStatus = ref<string>('all')
const currentPage = ref(1)
const orders = ref<Order[]>([])
const pagination = ref<OrdersPagination | null>(null)
const isLoading = ref(true)
const loadError = ref('')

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

function getStatusLabel(status: string): string {
  const match = orderStatuses.find(item => item.id === status)
  return match ? match.label : status
}

function formatPrice(price: number | string | undefined): string {
  return new Intl.NumberFormat('en-NG').format(Number(price) || 0)
}

function formatDate(date: string | undefined): string {
  return date ? new Date(date).toLocaleDateString() : 'Date unavailable'
}

async function loadOrders(page = currentPage.value) {
  isLoading.value = true
  loadError.value = ''
  try {
    const result = await getOrdersPage({
      page,
      per_page: PER_PAGE,
      status: activeStatus.value === 'all' ? undefined : activeStatus.value
    })
    orders.value = result.orders
    pagination.value = result.pagination
    currentPage.value = result.pagination?.current_page ?? page
  } catch (error: any) {
    orders.value = []
    pagination.value = null
    loadError.value = error?.data?.message || error?.message || 'Unable to load orders.'
  } finally {
    isLoading.value = false
  }
}

async function selectStatus(statusId: string) {
  if (activeStatus.value === statusId) return
  activeStatus.value = statusId
  await loadOrders(1)
}

async function onPageChanged(page: number) {
  await loadOrders(page)
  if (import.meta.client) {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
}

onMounted(() => {
  loadOrders(1)
})
</script>

<template>
  <LayoutsDashboard mode="buyer" page-title="My Orders">
    <!-- Status Filter Tabs -->
    <div
      role="tablist"
      aria-label="Order status filters"
      class="mb-6 flex w-full gap-1 overflow-x-auto rounded-ui border border-ui-border bg-surface p-1"
    >
      <button
        v-for="status in orderStatuses"
        :key="status.id"
        type="button"
        role="tab"
        :aria-selected="activeStatus === status.id"
        :class="activeStatus === status.id
          ? 'bg-brand text-brand-foreground font-medium'
          : 'text-content-muted hover:bg-surface-muted hover:text-content'"
        class="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-ui-sm px-4 py-2 text-sm transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        @click="selectStatus(status.id)"
      >
        <span>{{ status.label }}</span>
        <span
          v-if="activeStatus === status.id && pagination"
          class="rounded-full bg-brand-foreground/15 px-1.5 py-0.5 text-xs leading-none text-brand-foreground"
        >
          {{ pagination.total }}
        </span>
      </button>
    </div>

    <!-- Error State -->
    <div v-if="loadError" class="mb-6">
      <UiResponse
        status="error"
        title="Unable to load orders"
        :description="loadError"
        action-label="Try again"
        @action="loadOrders(currentPage)"
      />
    </div>

    <!-- Loading Skeletons -->
    <div v-else-if="isLoading" class="space-y-4" aria-label="Loading orders">
      <div v-for="n in 4" :key="`buyer-order-skel-${n}`" class="rounded-ui border border-ui-border bg-surface p-5">
        <UiSkeleton height="1.25rem" width="35%" class="mb-3" />
        <UiSkeleton height="1rem" width="55%" />
      </div>
    </div>

    <!-- Orders List -->
    <template v-else-if="orders.length > 0">
      <ul class="space-y-4">
        <li
          v-for="order in orders"
          :key="order.id"
          class="rounded-ui border border-ui-border bg-surface p-5 transition-[border-color,box-shadow] duration-fast hover:border-brand/60 hover:shadow-ui-subtle"
        >
          <div class="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div class="min-w-0 flex-1">
              <div class="mb-2 flex flex-wrap items-center gap-3">
                <h3 class="text-base font-semibold text-content">
                  Order #{{ order.order_number || order.id }}
                </h3>
                <UiBadge :severity="statusSeverity(order.status)" size="normal">
                  {{ getStatusLabel(order.status) }}
                </UiBadge>
                <UiBadge v-if="order.refund?.status || order.refund_status" severity="info" size="small">
                  Refund: {{ order.refund?.status || order.refund_status }}
                </UiBadge>
              </div>
              <p class="mb-1 text-xs text-content-muted">{{ formatDate(order.created_at) }}</p>
              <p class="text-sm text-content">
                {{ order.items?.length || 0 }} {{ (order.items?.length || 0) === 1 ? 'item' : 'items' }} •
                <span class="font-semibold">₦{{ formatPrice(order.total) }}</span>
              </p>
            </div>

            <div class="shrink-0">
              <UiButton
                variant="primary"
                size="sm"
                :to="{ name: 'username-buying-orders-id', params: { username, id: order.order_number || order.id } }"
              >
                View Details
              </UiButton>
            </div>
          </div>
        </li>
      </ul>

      <div v-if="pagination && pagination.last_page > 1" class="mt-8 flex flex-col items-center justify-between gap-4 border-t border-ui-border pt-6 sm:flex-row">
        <p class="text-xs text-content-muted">
          Page {{ pagination.current_page }} of {{ pagination.last_page }} ({{ pagination.total }} {{ pagination.total === 1 ? 'order' : 'orders' }})
        </p>
        <UiPagination
          :current-page="pagination.current_page"
          :total-pages="pagination.last_page"
          :disabled="isLoading"
          @page-changed="onPageChanged"
        />
      </div>
    </template>

    <!-- Empty State -->
    <div v-else class="flex flex-col items-center justify-center rounded-ui border border-ui-border bg-surface px-6 py-14 text-center">
      <div class="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-surface-muted text-content-muted">
        <UiIcon name="cart" size="md" />
      </div>
      <UiTypographyH3 class="mb-2">
        {{ activeStatus === 'all' ? 'No orders yet' : `No ${getStatusLabel(activeStatus).toLowerCase()} orders` }}
      </UiTypographyH3>
      <UiTypographyP class="mb-6 text-sm text-content-muted">
        {{ activeStatus === 'all'
          ? "You haven't placed any orders yet. Start shopping to see your orders here."
          : 'Orders with this status will appear here.' }}
      </UiTypographyP>
      <UiButton v-if="activeStatus !== 'all'" variant="outline" size="sm" @click="selectStatus('all')">
        View all orders
      </UiButton>
      <UiButton v-else variant="primary" size="sm" to="/marketplace">
        Browse Products
      </UiButton>
    </div>
  </LayoutsDashboard>
</template>
