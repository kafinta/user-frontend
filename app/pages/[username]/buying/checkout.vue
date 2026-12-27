<template>
  <LayoutsDashboard mode="buyer">
    <div class="w-full">
      <div class="mb-8">
        <NuxtLink :to="{ name: 'username-buying-cart', params: { username: username } }" class="text-sm text-brand hover:underline">Back to cart</NuxtLink>
        <UiTypographyH2 class="mt-3">Checkout</UiTypographyH2>
        <UiTypographyP class="mt-2 text-content-muted">Enter your delivery details and choose a shipping method. Your final total is calculated by the server before payment.</UiTypographyP>
      </div>

      <div v-if="error" class="mb-6 rounded-ui border border-status-danger/30 bg-status-danger/10 p-4 text-sm text-status-danger" role="alert">{{ error }}</div>
      <div v-if="cartStore.hasUnavailableItems" class="mb-6 rounded-ui border border-status-danger/30 bg-status-danger/10 p-4 text-sm text-status-danger" role="alert">
        <p>Some items are unavailable or exceed current stock. Return to your cart to update or remove them before checkout.</p>
        <NuxtLink
          :to="{ name: 'username-buying-cart', params: { username: username } }"
          class="mt-2 inline-flex font-medium underline underline-offset-2"
        >
          Review cart items
        </NuxtLink>
      </div>

      <div class="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <form class="border-y border-ui-border py-6" @submit.prevent="submitCheckout">
          <div class="grid gap-5 sm:grid-cols-2">
            <FormInput v-model:inputValue="form.shipping_name" label="Full name" :error="errors.shipping_name" autocomplete="name" />
            <FormInput v-model:inputValue="form.shipping_phone" label="Phone number" :error="errors.shipping_phone" autocomplete="tel" />
            <FormInput v-model:inputValue="form.shipping_address" label="Street address" :error="errors.shipping_address" class="sm:col-span-2" autocomplete="street-address" />
            <FormInput v-model:inputValue="form.shipping_city" label="City" :error="errors.shipping_city" autocomplete="address-level2" />
            <FormInput v-model:inputValue="form.shipping_state" label="State" :error="errors.shipping_state" autocomplete="address-level1" />
            <FormInput v-model:inputValue="form.shipping_postal_code" label="Postal code" :error="errors.shipping_postal_code" autocomplete="postal-code" />
            <FormInput v-model:inputValue="form.shipping_country" label="Country" :error="errors.shipping_country" autocomplete="country-name" />
          </div>

          <!-- Shipping Method Selection -->
          <fieldset class="mt-8 border-t border-ui-border pt-6">
            <legend class="text-sm font-semibold text-content">Shipping method</legend>
            <p class="mt-1 text-xs text-content-muted">Changing your shipping method updates shipping and order totals from the server.</p>

            <div v-if="isLoadingShippingMethods" class="mt-4 space-y-3" aria-label="Loading shipping methods">
              <UiSkeleton v-for="n in 2" :key="`ship-skel-${n}`" height="4.5rem" />
            </div>

            <div v-else-if="shippingMethodsError" class="mt-4 rounded-ui border border-status-danger/30 bg-status-danger/10 p-4 text-sm text-status-danger" role="alert">
              <p>{{ shippingMethodsError }}</p>
              <UiButton type="button" variant="outline" size="sm" class="mt-3" @click="loadShippingMethods(true)">
                Retry shipping methods
              </UiButton>
            </div>

            <div v-else-if="shippingMethods.length > 0" class="mt-4 space-y-3">
              <label
                v-for="method in shippingMethods"
                :key="method.id"
                :class="[
                  'flex cursor-pointer items-start justify-between gap-4 rounded-ui border p-4 transition-colors duration-fast',
                  form.shipping_method === method.id
                    ? 'border-brand bg-brand/5'
                    : 'border-ui-border bg-surface hover:border-ui-border-strong'
                ]"
              >
                <div class="flex items-start gap-3">
                  <input
                    v-model="form.shipping_method"
                    type="radio"
                    name="shipping_method"
                    :value="method.id"
                    class="mt-1 h-4 w-4 accent-brand"
                    @change="onShippingMethodChange"
                  >
                  <div>
                    <p class="text-sm font-medium text-content">{{ method.name }}</p>
                    <p v-if="method.description" class="mt-0.5 text-xs text-content-muted">{{ method.description }}</p>
                    <p v-else-if="method.delivery_estimate" class="mt-0.5 text-xs text-content-muted">Estimated delivery: {{ method.delivery_estimate }}</p>
                    <p v-if="method.free_above && !method.is_free" class="mt-1 text-xs text-brand">
                      Free on orders over ₦{{ formatPrice(method.free_above) }}
                    </p>
                  </div>
                </div>
                <div class="shrink-0 text-right text-sm font-semibold text-content">
                  <span v-if="method.is_free || method.price === 0" class="text-status-success">Free</span>
                  <span v-else>₦{{ formatPrice(method.price) }}</span>
                  <p v-if="method.is_free && method.original_price && method.original_price > 0" class="text-xs font-normal text-content-muted line-through">
                    ₦{{ formatPrice(method.original_price) }}
                  </p>
                </div>
              </label>
              <p v-if="errors.shipping_method" class="text-xs text-status-danger" role="alert">{{ errors.shipping_method }}</p>
            </div>

            <p v-else class="mt-4 text-sm text-content-muted">Standard server shipping will be applied at calculation.</p>
          </fieldset>

          <div class="mt-6">
            <FormTextarea v-model:inputValue="form.notes" label="Delivery notes (optional)" :rows="3" />
          </div>

          <FormButton
            :loading="isSubmitting"
            loading-text="Processing..."
            :disabled="cartStore.isEmpty || cartStore.hasUnavailableItems || isCalculating || isLoadingShippingMethods || !checkoutSummary || (shippingMethods.length > 0 && !form.shipping_method)"
            class="mt-8"
          >
            Continue to payment
          </FormButton>
        </form>

        <aside class="h-fit rounded-ui border border-ui-border bg-surface-muted p-5">
          <UiTypographyH3 class="mb-5">Order summary</UiTypographyH3>
          <div class="space-y-3 border-b border-ui-border pb-5 text-sm">
            <div v-for="item in cartStore.items" :key="item.id" class="flex justify-between gap-4">
              <span class="min-w-0 text-content-muted">
                {{ item.product.name }}<template v-if="item.variant?.name"> ({{ item.variant.name }})</template> × {{ item.quantity }}
              </span>
            </div>
          </div>
          <div v-if="selectedShippingMethod" class="flex items-center justify-between border-b border-ui-border py-3 text-xs text-content-muted">
            <span>Shipping method</span>
            <span class="font-medium text-content">{{ selectedShippingMethod.name }}</span>
          </div>
          <div v-if="isCalculating" class="py-5 text-sm text-content-muted" role="status">
            Calculating your total…
          </div>
          <div v-else-if="!checkoutSummary" class="space-y-3 py-5">
            <p class="text-sm text-status-danger" role="alert">
              {{ calculationError || 'Checkout totals are unavailable.' }}
            </p>
            <UiButton type="button" variant="outline" @click="refreshCheckoutTotals">
              Retry calculation
            </UiButton>
          </div>
          <div v-else class="space-y-3 pt-5 text-sm">
            <div class="flex justify-between">
              <span class="text-content-muted">Subtotal</span>
              <span>₦{{ formatPrice(checkoutSummary.subtotal) }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-content-muted">Shipping</span>
              <span>{{ checkoutSummary.shipping === 0 ? 'Free' : `₦${formatPrice(checkoutSummary.shipping)}` }}</span>
            </div>
            <div class="flex justify-between border-b border-ui-border pb-3">
              <span class="text-content-muted">Tax</span>
              <span>₦{{ formatPrice(checkoutSummary.tax) }}</span>
            </div>
            <div class="flex justify-between font-semibold">
              <span>Total</span>
              <span class="text-brand">₦{{ formatPrice(checkoutSummary.total) }}</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  </LayoutsDashboard>
</template>

<script setup lang="ts">
import { computed, reactive, ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '~/stores/auth'
import { useCartStore } from '~/stores/cart'
import { useCartApi } from '~/composables/useCartApi'
import { useOrdersApi, type ShippingAddress } from '~/composables/useOrdersApi'
import type { ShippingMethod } from '~/utils/orders'
import type { CheckoutSummary } from '~/utils/checkout'

definePageMeta({
  middleware: ['auth'],
  requiresAuth: true,
  requiresVerification: true
})

const router = useRouter()
const authStore = useAuthStore()
const cartStore = useCartStore()
const { fetchCart } = useCartApi()
const { getShippingMethods, calculateCheckout, placeOrder } = useOrdersApi()
const username = authStore.user?.username || 'user'
const isSubmitting = ref(false)
const isCalculating = ref(false)
const isLoadingShippingMethods = ref(true)
const error = ref('')
const calculationError = ref('')
const shippingMethodsError = ref('')
const shippingMethods = ref<ShippingMethod[]>([])
const checkoutSummary = ref<CheckoutSummary | null>(null)
const errors = reactive<Record<string, string>>({})
const form = reactive<ShippingAddress>({
  shipping_name: authStore.user?.name || '',
  shipping_address: '',
  shipping_city: '',
  shipping_state: '',
  shipping_postal_code: '',
  shipping_country: 'Nigeria',
  shipping_phone: '',
  shipping_method: '',
  notes: ''
})

const selectedShippingMethod = computed(() =>
  shippingMethods.value.find(method => method.id === form.shipping_method) || null
)

function formatPrice(price: number | string) {
  return new Intl.NumberFormat('en-NG').format(Number(price) || 0)
}

function validateForm() {
  Object.keys(errors).forEach(key => delete errors[key])
  for (const field of ['shipping_name', 'shipping_address', 'shipping_city', 'shipping_state', 'shipping_postal_code', 'shipping_country', 'shipping_phone']) {
    if (!form[field as keyof ShippingAddress]) errors[field] = 'This field is required.'
  }
  if (shippingMethods.value.length > 0 && !form.shipping_method) {
    errors.shipping_method = 'Please select a shipping method.'
  }
  return Object.keys(errors).length === 0
}

async function loadShippingMethods(recalculateAfter = false) {
  isLoadingShippingMethods.value = true
  shippingMethodsError.value = ''
  try {
    shippingMethods.value = await getShippingMethods()
    const hasValidSelection = shippingMethods.value.some(method => method.id === form.shipping_method)
    if (!hasValidSelection) {
      form.shipping_method = shippingMethods.value[0]?.id || ''
    }
    if (recalculateAfter) {
      await refreshCheckoutTotals()
    }
  } catch (err: any) {
    shippingMethodsError.value = err?.data?.message || err?.message || 'Unable to load shipping methods.'
  } finally {
    isLoadingShippingMethods.value = false
  }
}

async function onShippingMethodChange() {
  delete errors.shipping_method
  await refreshCheckoutTotals()
}

async function refreshCheckoutTotals() {
  if (cartStore.isEmpty || isCalculating.value) return false

  isCalculating.value = true
  calculationError.value = ''
  checkoutSummary.value = null

  try {
    if (cartStore.hasUnavailableItems) {
      calculationError.value = 'Update or remove unavailable or over-stock items before checkout.'
      return false
    }
    const payload = {
      ...form,
      shipping_method: form.shipping_method || undefined
    }
    checkoutSummary.value = await calculateCheckout(payload)
    return true
  } catch (err: any) {
    calculationError.value = err?.data?.message || err?.message || 'Unable to calculate checkout totals.'
    return false
  } finally {
    isCalculating.value = false
  }
}

async function submitCheckout() {
  if (!validateForm() || isSubmitting.value) return
  error.value = ''
  if (cartStore.hasUnavailableItems) {
    error.value = 'Update or remove unavailable or over-stock items before checkout.'
    return
  }

  if (!await refreshCheckoutTotals()) {
    error.value = calculationError.value
    return
  }

  isSubmitting.value = true
  try {
    const payload: ShippingAddress = {
      ...form,
      shipping_method: form.shipping_method || undefined
    }
    const response = await placeOrder(payload)
    const data = response?.data?.data || response?.data
    const authorizationUrl = data?.payment?.authorization_url
    const reference = data?.payment?.reference
    const orderNumber = data?.order_number || data?.id || data?.order_id
    if (!authorizationUrl || !reference || !orderNumber) throw new Error('The payment session response is incomplete.')

    await router.push({
      name: 'username-buying-payment',
      params: { username },
      query: { reference, order: orderNumber }
    })
    if (import.meta.client) window.location.assign(authorizationUrl)
  } catch (err: any) {
    error.value = err?.data?.message || err?.message || 'Unable to start checkout. Please try again.'
  } finally {
    isSubmitting.value = false
  }
}

onMounted(async () => {
  try {
    if (!cartStore.hasLoaded) await fetchCart()
    if (cartStore.isEmpty) {
      await router.push({ name: 'username-buying-cart', params: { username } })
      return
    }
    await loadShippingMethods()
    await refreshCheckoutTotals()
  } catch (err: any) {
    error.value = err?.data?.message || err?.message || 'Unable to load checkout details.'
  }
})
</script>
