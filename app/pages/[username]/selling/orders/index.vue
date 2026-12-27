<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useOrdersApi, type Order } from '~/composables/useOrdersApi'
import type { OrdersPagination } from '~/utils/orders'
import { useAppToast } from '~/utils/toastify'

definePageMeta({
  middleware: ['auth'],
  requiresAuth: true,
  requiresVerification: true,
  requiresSeller: true
})

useHead({
  title: 'Manage Orders | Kafinta',
  meta: [
    { name: 'description', content: 'Manage your customer orders on Kafinta' }
  ]
})

const PER_PAGE = 15

const toast = useAppToast()
const { getSellerOrdersPage, updateSellerOrderStatus } = useOrdersApi()
const filters = ['all', 'pending', 'processing', 'shipped', 'delivered', 'cancelled'] as const
const statusOptions = ['processing', 'shipped', 'delivered', 'cancelled'] as const

const activeFilter = ref<string>('all')
const currentPage = ref(1)
const orders = ref<Order[]>([])
const pagination = ref<OrdersPagination | null>(null)
const isLoading = ref(true)
const error = ref('')
const updatingOrderId = ref<string | number | null>(null)

function formatPrice(price: number | string | undefined): string {
  return new Intl.NumberFormat('en-NG').format(Number(price) || 0)
}

function formatDate(date: string | undefined): string {
  return date ? new Date(date).toLocaleDateString() : 'Date unavailable'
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

async function loadOrders(page = currentPage.value) {
  isLoading.value = true
  error.value = ''
  try {
    const result = await getSellerOrdersPage({
      page,
      per_page: PER_PAGE,
      status: activeFilter.value === 'all' ? undefined : activeFilter.value
    })
    orders.value = result.orders
    pagination.value = result.pagination
    currentPage.value = result.pagination?.current_page ?? page
  } catch (err: any) {
    orders.value = []
    pagination.value = null
    error.value = err?.data?.message || err?.message || 'Unable to load orders.'
  } finally {
    isLoading.value = false
  }
}

async function selectFilter(filter: string) {
  if (activeFilter.value === filter) return
  activeFilter.value = filter
  await loadOrders(1)
}

async function onPageChanged(page: number) {
  await loadOrders(page)
  if (import.meta.client) {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
}

async function updateStatus(order: Order, nextStatus: string, selectEl?: HTMLSelectElement | null) {
  if (!nextStatus || nextStatus === order.status) return

  const previousStatus = order.status
  error.value = ''
  updatingOrderId.value = order.id
  try {
    const response = await updateSellerOrderStatus(order.id, nextStatus)
    const serverStatus = response?.data?.order?.status || response?.data?.status || nextStatus
    order.status = serverStatus
    toast.success('Order status updated')
    if (activeFilter.value !== 'all' && serverStatus !== activeFilter.value) {
      await loadOrders(currentPage.value)
    }
  } catch (err: any) {
    if (selectEl) {
      selectEl.value = previousStatus
    }
    const message = err?.data?.message || err?.message || 'Unable to update order status.'
    error.value = message
    toast.error(message)
  } finally {
    updatingOrderId.value = null
  }
}

onMounted(() => {
  loadOrders(1)
})
</script>

<template>
  <LayoutsDashboard mode="seller" page-title="Orders Overview">
    <!-- Status Filter Tabs -->
    <div
      role="tablist"
      aria-label="Order status filters"
      class="mb-6 flex w-full gap-1 overflow-x-auto rounded-ui border border-ui-border bg-surface p-1"
    >
      <button
        v-for="filter in filters"
        :key="filter"
        type="button"
        role="tab"
        :aria-selected="activeFilter === filter"
        @click="selectFilter(filter)"
        :class="activeFilter === filter
          ? 'bg-brand text-brand-foreground font-medium'
          : 'text-content-muted hover:bg-surface-muted hover:text-content'"
        class="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-ui-sm px-4 py-2 text-sm capitalize transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
      >
        <span>{{ filter }}</span>
        <span
          v-if="activeFilter === filter && pagination"
          class="rounded-full bg-brand-foreground/15 px-1.5 py-0.5 text-xs leading-none text-brand-foreground"
        >
          {{ pagination.total }}
        </span>
      </button>
    </div>

    <!-- Error State -->
    <div v-if="error" class="mb-6">
      <UiResponse
        status="error"
        title="Unable to load orders"
        :description="error"
        action-label="Try again"
        @action="loadOrders(currentPage)"
      />
    </div>

    <!-- Loading Skeletons -->
    <div v-if="isLoading" class="grid w-full grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
      <div v-for="n in 6" :key="`order-skel-${n}`" class="rounded-ui border border-ui-border bg-surface p-5 space-y-4">
        <UiSkeleton height="1.25rem" width="50%" />
        <UiSkeleton height="4rem" />
        <UiSkeleton height="2.5rem" />
      </div>
    </div>

    <!-- Orders Grid -->
    <template v-else-if="orders.length">
      <ul class="grid w-full grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        <li
          v-for="order in orders"
          :key="order.id"
          class="flex flex-col justify-between gap-4 rounded-ui border border-ui-border bg-surface p-5"
        >
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <p class="truncate text-base font-semibold text-content">
                Order #{{ order.order_number || order.id }}
              </p>
              <p class="mt-0.5 text-xs text-content-muted">{{ formatDate(order.created_at) }}</p>
            </div>
            <UiBadge :severity="statusSeverity(order.status)" size="normal" class="shrink-0 capitalize">
              {{ order.status }}
            </UiBadge>
          </div>

          <dl class="grid grid-cols-2 gap-4 border-y border-ui-border py-3 text-sm">
            <div>
              <dt class="text-xs text-content-muted">Items</dt>
              <dd class="mt-0.5 font-medium text-content">{{ order.items?.length || 0 }}</dd>
            </div>
            <div>
              <dt class="text-xs text-content-muted">Your total</dt>
              <dd class="mt-0.5 font-semibold text-content">₦{{ formatPrice(order.seller_subtotal ?? order.total ?? 0) }}</dd>
            </div>
          </dl>

          <div>
            <label :for="`status-${order.id}`" class="mb-1.5 block text-xs font-medium text-content-muted">
              Update Status
            </label>
            <select
              :id="`status-${order.id}`"
              :value="order.status"
              :disabled="updatingOrderId === order.id"
              @change="updateStatus(order, ($event.target as HTMLSelectElement).value, $event.target as HTMLSelectElement)"
              class="min-h-10 w-full rounded-ui border border-ui-border bg-surface px-3 py-2 text-sm capitalize text-content outline-none transition-colors duration-fast hover:border-ui-border-strong focus:border-brand focus-visible:ring-2 focus-visible:ring-brand/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <option v-if="order.status === 'pending'" value="pending" disabled>
                pending
              </option>
              <option v-for="statusOption in statusOptions" :key="statusOption" :value="statusOption">
                {{ statusOption }}
              </option>
            </select>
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
      <div class="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-surface-muted text-content-muted">
        <UiIcon name="orders" size="md" />
      </div>
      <p class="text-base font-medium text-content">
        {{ activeFilter === 'all' ? 'No orders yet' : `No ${activeFilter} orders` }}
      </p>
      <p class="mt-1 text-sm text-content-muted">Orders matching this filter will appear here.</p>
      <UiButton v-if="activeFilter !== 'all'" variant="outline" size="sm" class="mt-4" @click="selectFilter('all')">
        View all orders
      </UiButton>
    </div>
  </LayoutsDashboard>
</template>
