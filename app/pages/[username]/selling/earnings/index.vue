<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useAuthStore } from '~/stores/auth'
import { useEarningsApi } from '~/composables/useEarningsApi'
import type {
  EarningsPagination,
  EarningsSummary,
  SellerEarningItem,
  SellerPayoutItem
} from '~/utils/earnings'

definePageMeta({
  middleware: ['auth'],
  requiresAuth: true,
  requiresVerification: true,
  requiresSeller: true
})

useHead({
  title: 'Earnings | Kafinta',
  meta: [
    { name: 'description', content: 'Track your earnings and manage withdrawals on Kafinta' }
  ]
})

type HistoryTab = 'earnings' | 'payouts'

const PER_PAGE = 15

const authStore = useAuthStore()
const { getSummary, getEarningsPage, getPayoutsPage, requestPayout } = useEarningsApi()
const username = computed(() => authStore.user?.username || 'user')

const summary = ref<EarningsSummary | null>(null)
const isLoadingSummary = ref(true)
const summaryError = ref('')

const activeTab = ref<HistoryTab>('earnings')

const earnings = ref<SellerEarningItem[]>([])
const earningsPagination = ref<EarningsPagination | null>(null)
const earningsPage = ref(1)
const isLoadingEarnings = ref(true)
const earningsError = ref('')

const payouts = ref<SellerPayoutItem[]>([])
const payoutsPagination = ref<EarningsPagination | null>(null)
const payoutsPage = ref(1)
const isLoadingPayouts = ref(true)
const payoutsError = ref('')

const showWithdrawForm = ref(false)
const withdrawAmountInput = ref('')
const withdrawError = ref('')
const isRequestingPayout = ref(false)

const availableBalance = computed(() => summary.value?.available ?? 0)
const canWithdraw = computed(() => !isLoadingSummary.value && availableBalance.value > 0)

const summaryCards = computed(() => [
  {
    label: 'Available Balance',
    value: `₦${formatPrice(summary.value?.available)}`,
    icon: 'wallet' as const,
    hint: 'Ready to withdraw'
  },
  {
    label: 'Pending Clearance',
    value: `₦${formatPrice(summary.value?.pending)}`,
    icon: 'clock' as const,
    hint: 'Awaiting clearing window'
  },
  {
    label: 'Processing Payouts',
    value: `₦${formatPrice(summary.value?.processing_payouts)}`,
    icon: 'refresh' as const,
    hint: 'Transfer in progress'
  },
  {
    label: 'Paid Out',
    value: `₦${formatPrice(summary.value?.paid_out)}`,
    icon: 'circle-check' as const,
    hint: 'Settled to your account'
  }
])

function formatPrice(amount: number | string | undefined): string {
  return new Intl.NumberFormat('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(Number(amount) || 0)
}

function formatDate(date: string | undefined | null): string {
  return date ? new Date(date).toLocaleDateString() : 'Date unavailable'
}

function earningStatusSeverity(status: string): 'success' | 'danger' | 'warning' | 'info' | 'secondary' {
  switch (String(status).toLowerCase()) {
    case 'available':
    case 'paid':
    case 'settled':
      return 'success'
    case 'pending':
      return 'warning'
    case 'refunded':
    case 'reversed':
    case 'cancelled':
      return 'danger'
    default:
      return 'info'
  }
}

function payoutStatusSeverity(status: string): 'success' | 'danger' | 'warning' | 'info' | 'secondary' {
  switch (String(status).toLowerCase()) {
    case 'completed':
    case 'paid':
      return 'success'
    case 'failed':
    case 'rejected':
    case 'cancelled':
      return 'danger'
    case 'processing':
      return 'info'
    case 'pending':
      return 'warning'
    default:
      return 'secondary'
  }
}

async function loadSummary() {
  isLoadingSummary.value = true
  summaryError.value = ''
  try {
    summary.value = await getSummary()
  } catch (err: any) {
    summary.value = null
    summaryError.value = err?.data?.message || err?.message || 'Unable to load earnings summary.'
  } finally {
    isLoadingSummary.value = false
  }
}

async function loadEarnings(page = earningsPage.value) {
  isLoadingEarnings.value = true
  earningsError.value = ''
  try {
    const result = await getEarningsPage({ page, per_page: PER_PAGE })
    earnings.value = result.items
    earningsPagination.value = result.pagination
    earningsPage.value = result.pagination?.current_page ?? page
  } catch (err: any) {
    earnings.value = []
    earningsPagination.value = null
    earningsError.value = err?.data?.message || err?.message || 'Unable to load earnings history.'
  } finally {
    isLoadingEarnings.value = false
  }
}

async function loadPayouts(page = payoutsPage.value) {
  isLoadingPayouts.value = true
  payoutsError.value = ''
  try {
    const result = await getPayoutsPage({ page, per_page: PER_PAGE })
    payouts.value = result.items
    payoutsPagination.value = result.pagination
    payoutsPage.value = result.pagination?.current_page ?? page
  } catch (err: any) {
    payouts.value = []
    payoutsPagination.value = null
    payoutsError.value = err?.data?.message || err?.message || 'Unable to load payout history.'
  } finally {
    isLoadingPayouts.value = false
  }
}

async function refreshAll() {
  await Promise.all([
    loadSummary(),
    loadEarnings(earningsPage.value),
    loadPayouts(payoutsPage.value)
  ])
}

async function submitPayoutRequest() {
  withdrawError.value = ''

  let customAmount: number | undefined
  const trimmed = withdrawAmountInput.value.trim()
  if (trimmed !== '') {
    const parsed = Number(trimmed)
    if (!Number.isFinite(parsed) || parsed <= 0) {
      withdrawError.value = 'Enter a valid payout amount greater than zero.'
      return
    }
    if (parsed > availableBalance.value) {
      withdrawError.value = `Requested amount exceeds your available balance (₦${formatPrice(availableBalance.value)}).`
      return
    }
    customAmount = parsed
  }

  isRequestingPayout.value = true
  try {
    await requestPayout(customAmount)
    withdrawAmountInput.value = ''
    showWithdrawForm.value = false
    activeTab.value = 'payouts'
    await Promise.all([loadSummary(), loadPayouts(1), loadEarnings(1)])
  } catch (err: any) {
    withdrawError.value = err?.data?.message || err?.message || 'Unable to submit payout request.'
  } finally {
    isRequestingPayout.value = false
  }
}

onMounted(refreshAll)
</script>

<template>
  <LayoutsDashboard mode="seller" page-title="Earnings Overview">
    <!-- Top Actions -->
    <div class="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl font-semibold text-content">Earnings &amp; Payouts</h1>
        <p class="mt-1 text-sm text-content-muted">
          Track cleared revenue, platform fees, and bank withdrawal requests.
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-3">
        <UiButton
          variant="outline"
          size="sm"
          :to="{ name: 'username-selling-onboarding-payment', params: { username } }"
        >
          Payment Details
        </UiButton>
        <UiButton
          variant="primary"
          size="sm"
          :disabled="!canWithdraw"
          @click="showWithdrawForm = !showWithdrawForm"
        >
          <UiIcon name="wallet" size="xs" />
          {{ showWithdrawForm ? 'Hide Withdrawal Form' : 'Request Payout' }}
        </UiButton>
      </div>
    </div>

    <!-- Summary KPI Grid -->
    <div v-if="isLoadingSummary" class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Loading earnings summary">
      <UiSkeleton v-for="n in 4" :key="`earn-skel-${n}`" height="6rem" />
    </div>

    <div v-else-if="summaryError" class="mb-6">
      <UiResponse
        status="error"
        title="Unable to load earnings summary"
        :description="summaryError"
        action-label="Try again"
        @action="loadSummary"
      />
    </div>

    <template v-else-if="summary">
      <section aria-label="Earnings summary" class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div
          v-for="card in summaryCards"
          :key="card.label"
          class="flex items-start gap-4 rounded-ui border border-ui-border bg-surface p-5"
        >
          <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-ui bg-brand/15 text-brand">
            <UiIcon :name="card.icon" size="md" />
          </div>
          <div class="min-w-0">
            <p class="text-xs font-medium text-content-muted">{{ card.label }}</p>
            <p class="mt-0.5 truncate text-xl font-semibold text-content sm:text-2xl">{{ card.value }}</p>
            <p class="mt-1 text-xs text-content-muted">{{ card.hint }}</p>
          </div>
        </div>
      </section>

      <!-- Lifetime Totals Strip -->
      <section
        aria-label="Lifetime earnings totals"
        class="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-ui border border-ui-border bg-surface-subtle px-5 py-3.5 text-xs sm:text-sm"
      >
        <div class="flex flex-wrap items-center gap-6">
          <div>
            <span class="text-content-muted">Total Gross: </span>
            <span class="font-semibold text-content">₦{{ formatPrice(summary.total_gross) }}</span>
          </div>
          <div>
            <span class="text-content-muted">Platform Fees: </span>
            <span class="font-semibold text-content">₦{{ formatPrice(summary.total_fees) }}</span>
          </div>
          <div>
            <span class="text-content-muted">Total Net: </span>
            <span class="font-semibold text-brand">₦{{ formatPrice(summary.total_net) }}</span>
          </div>
        </div>
        <p v-if="availableBalance <= 0" class="text-xs text-content-muted">
          Deliver orders to accumulate available balance for withdrawal.
        </p>
      </section>
    </template>

    <!-- Request Payout Form -->
    <section
      v-if="showWithdrawForm"
      aria-label="Request payout"
      class="mt-6 rounded-ui border border-ui-border bg-surface p-5 sm:p-6"
    >
      <div class="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 class="text-base font-semibold text-content">Request Withdrawal</h2>
          <p class="mt-1 text-xs text-content-muted">
            Leave the amount blank to withdraw your full available balance of
            <span class="font-semibold text-content">₦{{ formatPrice(availableBalance) }}</span>.
          </p>
        </div>
        <NuxtLink
          :to="{ name: 'username-selling-onboarding-payment', params: { username } }"
          class="text-xs font-medium text-brand hover:underline"
        >
          Update payout bank account
        </NuxtLink>
      </div>

      <div v-if="withdrawError" class="mb-4 rounded-ui border border-status-danger/30 bg-status-danger/10 p-3 text-sm text-status-danger" role="alert">
        {{ withdrawError }}
      </div>

      <form class="flex flex-col gap-4 sm:flex-row sm:items-end" @submit.prevent="submitPayoutRequest">
        <div class="flex-1">
          <FormInput
            v-model:inputValue="withdrawAmountInput"
            label="Withdrawal amount (optional)"
            type="number"
            placeholder="Leave empty for full available balance"
            :disabled="isRequestingPayout"
          />
        </div>
        <div class="flex gap-2">
          <UiButton
            type="button"
            variant="outline"
            size="md"
            :disabled="isRequestingPayout"
            @click="showWithdrawForm = false"
          >
            Cancel
          </UiButton>
          <UiButton
            type="submit"
            variant="primary"
            size="md"
            :loading="isRequestingPayout"
            loading-text="Submitting..."
          >
            Submit Payout Request
          </UiButton>
        </div>
      </form>
    </section>

    <!-- Ledger Tabs -->
    <div
      role="tablist"
      aria-label="Earnings and payout history"
      class="mt-8 mb-6 flex w-full gap-1 rounded-ui border border-ui-border bg-surface p-1 sm:w-fit"
    >
      <button
        type="button"
        role="tab"
        :aria-selected="activeTab === 'earnings'"
        :class="activeTab === 'earnings'
          ? 'bg-brand text-brand-foreground font-medium'
          : 'text-content-muted hover:bg-surface-muted hover:text-content'"
        class="inline-flex items-center gap-2 rounded-ui-sm px-4 py-2 text-sm transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        @click="activeTab = 'earnings'"
      >
        <span>Earnings History</span>
        <span
          v-if="earningsPagination"
          class="rounded-full px-1.5 py-0.5 text-xs leading-none"
          :class="activeTab === 'earnings' ? 'bg-brand-foreground/15 text-brand-foreground' : 'bg-surface-muted text-content-muted'"
        >
          {{ earningsPagination.total }}
        </span>
      </button>
      <button
        type="button"
        role="tab"
        :aria-selected="activeTab === 'payouts'"
        :class="activeTab === 'payouts'
          ? 'bg-brand text-brand-foreground font-medium'
          : 'text-content-muted hover:bg-surface-muted hover:text-content'"
        class="inline-flex items-center gap-2 rounded-ui-sm px-4 py-2 text-sm transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        @click="activeTab = 'payouts'"
      >
        <span>Payout History</span>
        <span
          v-if="payoutsPagination"
          class="rounded-full px-1.5 py-0.5 text-xs leading-none"
          :class="activeTab === 'payouts' ? 'bg-brand-foreground/15 text-brand-foreground' : 'bg-surface-muted text-content-muted'"
        >
          {{ payoutsPagination.total }}
        </span>
      </button>
    </div>

    <!-- Earnings History Panel -->
    <section v-if="activeTab === 'earnings'" aria-label="Earnings history">
      <div v-if="earningsError" class="mb-6">
        <UiResponse
          status="error"
          title="Unable to load earnings history"
          :description="earningsError"
          action-label="Try again"
          @action="loadEarnings(earningsPage)"
        />
      </div>

      <div v-else-if="isLoadingEarnings" class="space-y-3" aria-label="Loading earnings history">
        <UiSkeleton v-for="n in 4" :key="`earn-row-skel-${n}`" height="4.5rem" />
      </div>

      <template v-else-if="earnings.length > 0">
        <ul class="space-y-3">
          <li
            v-for="item in earnings"
            :key="item.id"
            class="flex flex-col gap-4 rounded-ui border border-ui-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2.5">
                <p class="text-sm font-semibold text-content">
                  {{ item.order_number ? `Order #${item.order_number}` : `Earning #${item.id}` }}
                </p>
                <UiBadge :severity="earningStatusSeverity(item.status)" size="small" class="capitalize">
                  {{ item.status }}
                </UiBadge>
              </div>
              <p v-if="item.product_name" class="mt-1 truncate text-xs text-content-muted">
                {{ item.product_name }}
              </p>
              <p class="mt-1 text-xs text-content-muted">{{ formatDate(item.created_at) }}</p>
            </div>

            <dl class="grid grid-cols-3 gap-4 border-t border-ui-border pt-3 text-sm sm:border-t-0 sm:pt-0 sm:text-right">
              <div>
                <dt class="text-xs text-content-muted">Gross</dt>
                <dd class="font-medium text-content">₦{{ formatPrice(item.gross_amount) }}</dd>
              </div>
              <div>
                <dt class="text-xs text-content-muted">Fee</dt>
                <dd class="font-medium text-content-muted">-₦{{ formatPrice(item.platform_fee) }}</dd>
              </div>
              <div>
                <dt class="text-xs text-content-muted">Net</dt>
                <dd class="font-semibold text-brand">₦{{ formatPrice(item.net_amount) }}</dd>
              </div>
            </dl>
          </li>
        </ul>

        <div v-if="earningsPagination && earningsPagination.last_page > 1" class="mt-6 flex flex-col items-center justify-between gap-4 border-t border-ui-border pt-6 sm:flex-row">
          <p class="text-xs text-content-muted">
            Page {{ earningsPagination.current_page }} of {{ earningsPagination.last_page }}
          </p>
          <UiPagination
            :current-page="earningsPagination.current_page"
            :total-pages="earningsPagination.last_page"
            :disabled="isLoadingEarnings"
            @page-changed="loadEarnings"
          />
        </div>
      </template>

      <div v-else class="flex flex-col items-center justify-center rounded-ui border border-ui-border bg-surface px-6 py-12 text-center">
        <div class="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-surface-muted text-content-muted">
          <UiIcon name="wallet" size="md" />
        </div>
        <p class="text-base font-medium text-content">No earnings recorded yet</p>
        <p class="mt-1 text-sm text-content-muted">
          Earnings are recorded once ordered items are marked delivered.
        </p>
      </div>
    </section>

    <!-- Payout History Panel -->
    <section v-else aria-label="Payout history">
      <div v-if="payoutsError" class="mb-6">
        <UiResponse
          status="error"
          title="Unable to load payout history"
          :description="payoutsError"
          action-label="Try again"
          @action="loadPayouts(payoutsPage)"
        />
      </div>

      <div v-else-if="isLoadingPayouts" class="space-y-3" aria-label="Loading payout history">
        <UiSkeleton v-for="n in 4" :key="`payout-row-skel-${n}`" height="4.5rem" />
      </div>

      <template v-else-if="payouts.length > 0">
        <ul class="space-y-3">
          <li
            v-for="payout in payouts"
            :key="payout.id"
            class="flex flex-col gap-3 rounded-ui border border-ui-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2.5">
                <p class="text-sm font-semibold text-content">
                  {{ payout.reference ? `Ref: ${payout.reference}` : `Payout #${payout.id}` }}
                </p>
                <UiBadge :severity="payoutStatusSeverity(payout.status)" size="small" class="capitalize">
                  {{ payout.status }}
                </UiBadge>
              </div>
              <p v-if="payout.bank_name || payout.account_number" class="mt-1 text-xs text-content-muted">
                {{ [payout.bank_name, payout.account_number].filter(Boolean).join(' • ') }}
              </p>
              <p v-if="payout.failure_reason" class="mt-1 text-xs text-status-danger">
                {{ payout.failure_reason }}
              </p>
              <p class="mt-1 text-xs text-content-muted">{{ formatDate(payout.created_at) }}</p>
            </div>

            <div class="text-left sm:text-right">
              <p class="text-xs text-content-muted">Payout amount</p>
              <p class="text-base font-semibold text-content">₦{{ formatPrice(payout.amount) }}</p>
            </div>
          </li>
        </ul>

        <div v-if="payoutsPagination && payoutsPagination.last_page > 1" class="mt-6 flex flex-col items-center justify-between gap-4 border-t border-ui-border pt-6 sm:flex-row">
          <p class="text-xs text-content-muted">
            Page {{ payoutsPagination.current_page }} of {{ payoutsPagination.last_page }}
          </p>
          <UiPagination
            :current-page="payoutsPagination.current_page"
            :total-pages="payoutsPagination.last_page"
            :disabled="isLoadingPayouts"
            @page-changed="loadPayouts"
          />
        </div>
      </template>

      <div v-else class="flex flex-col items-center justify-center rounded-ui border border-ui-border bg-surface px-6 py-12 text-center">
        <div class="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-surface-muted text-content-muted">
          <UiIcon name="wallet" size="md" />
        </div>
        <p class="text-base font-medium text-content">No payout requests yet</p>
        <p class="mt-1 text-sm text-content-muted">
          Submit a payout request once you have available cleared funds.
        </p>
      </div>
    </section>
  </LayoutsDashboard>
</template>
