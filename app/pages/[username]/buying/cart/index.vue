<template>
  <LayoutsDashboard mode="buyer" page-title="My Cart">
    <div class="w-full">
      <!-- Error State -->
      <div v-if="error" class="mb-6 rounded-ui border border-status-danger/30 bg-status-danger/10 p-4 text-sm text-status-danger" role="alert">
        {{ error }}
      </div>

      <!-- Empty Cart State -->
      <template v-if="cartStore.isEmpty && !isLoading">
        <div class="flex flex-col items-center justify-center rounded-ui border border-ui-border bg-surface px-6 py-16 text-center">
          <div class="mb-6 flex h-24 w-24 items-center justify-center rounded-full border border-ui-border bg-surface-muted p-6">
            <UiIcon name="cart" size="xl" class="text-content-muted" />
          </div>
          <UiTypographyH3 class="mb-3">Your cart is empty</UiTypographyH3>
          <UiTypographyP class="mb-6 max-w-md text-content-muted">
            Start shopping to add items to your cart
          </UiTypographyP>
          <UiButton variant="primary" :to="{ path: '/marketplace' }">
            Continue Shopping
          </UiButton>
        </div>
      </template>

      <!-- Loading State -->
      <template v-else-if="isLoading">
        <div class="grid gap-6" aria-label="Loading cart">
          <UiSkeleton height="120px" v-for="i in 3" :key="`skeleton-${i}`" class="rounded-ui" />
        </div>
      </template>

      <!-- Cart Items -->
      <template v-else>
        <div class="mb-6 flex items-baseline justify-between gap-4">
          <UiTypographyH2>My Cart</UiTypographyH2>
          <span class="whitespace-nowrap text-sm text-content-muted">
            {{ cartStore.totalItems }} item{{ cartStore.totalItems === 1 ? '' : 's' }}
          </span>
        </div>
        <p v-if="cartStore.hasUnavailableItems" class="mb-5 rounded-ui border border-status-danger/30 bg-status-danger/10 p-4 text-sm text-status-danger" role="alert">
          Some items are unavailable or exceed current stock. Update or remove them before checkout.
        </p>
        <div class="grid grid-cols-1 gap-8 lg:grid-cols-3">
          <!-- Items List -->
          <div class="lg:col-span-2">
            <div class="divide-y divide-ui-border border-y border-ui-border pt-4">
              <CartItem
                v-for="item in cartStore.items"
                :key="item.id"
                :item="item"
                :error="itemUpdateErrors[String(item.id)] || ''"
                @update-quantity="handleUpdateQuantity"
                @remove="handleRemoveItem"
              />
            </div>
          </div>

          <!-- Cart Summary -->
          <div class="lg:col-span-1">
            <div class="sticky top-20 rounded-ui border border-ui-border bg-surface-muted p-6">
              <UiTypographyH3 class="mb-4">Order Summary</UiTypographyH3>

              <div class="mb-6 space-y-3 border-b border-ui-border pb-6 text-sm">
                <div class="flex justify-between text-content-muted">
                  <span>Subtotal</span>
                  <span class="text-content">₦{{ formatPrice(cartStore.subtotal) }}</span>
                </div>
                <div class="flex justify-between text-content-muted">
                  <span>Shipping &amp; tax</span>
                  <span>Calculated at checkout</span>
                </div>
              </div>

              <div class="mb-6 flex justify-between font-semibold">
                <UiTypographyH3>Estimated Total</UiTypographyH3>
                <UiTypographyH3 class="text-brand">₦{{ formatPrice(cartStore.total) }}</UiTypographyH3>
              </div>

              <FormButton
                :loading="isCheckingOut"
                loading-text="Proceeding..."
                :disabled="cartStore.isEmpty || cartStore.hasUnavailableItems"
                class="mb-3 w-full justify-center"
                @click="handleCheckout"
              >
                Proceed to Checkout
              </FormButton>

              <UiButton
                variant="secondary"
                class="w-full"
                @click="handleContinueShopping"
              >
                Continue Shopping
              </UiButton>
            </div>
          </div>
        </div>
      </template>
    </div>
  </LayoutsDashboard>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '~/stores/auth'
import { useCartStore } from '~/stores/cart'
import { useCartApi } from '~/composables/useCartApi'
import { useGuestCart } from '~/composables/useGuestCart'

definePageMeta({
  middleware: ['auth'],
  requiresAuth: true,
  requiresVerification: true
})

useHead({
  title: 'My Cart | Kafinta',
  meta: [
    { name: 'description', content: 'View and manage items in your shopping cart' }
  ]
})

const router = useRouter()
const authStore = useAuthStore()
const cartStore = useCartStore()
const guestCart = useGuestCart()
const { fetchCart, removeFromCart, updateCartItem } = useCartApi()

const isLoading = ref<boolean>(true)
const isCheckingOut = ref<boolean>(false)
const error = ref<string | null>(null)
const itemUpdateErrors = ref<Record<string, string>>({})

function formatPrice(price: number): string {
  const numPrice = Number(price) || 0
  return new Intl.NumberFormat('en-NG').format(numPrice)
}

async function handleUpdateQuantity(itemId: number, quantity: number): Promise<void> {
  const key = String(itemId)
  delete itemUpdateErrors.value[key]
  if (quantity <= 0) {
    await handleRemoveItem(itemId)
  } else {
    try {
      const response = await updateCartItem(itemId, quantity)
      if (response?.status !== 'success') {
        itemUpdateErrors.value[key] = response?.message || 'Unable to update item quantity.'
      }
    } catch (err: any) {
      itemUpdateErrors.value[key] = err?.data?.message || err?.message || 'Unable to update item quantity.'
    }
  }
}

async function handleRemoveItem(itemId: number): Promise<void> {
  delete itemUpdateErrors.value[String(itemId)]
  await removeFromCart(itemId)
}

function handleContinueShopping() {
  router.push('/marketplace')
}

async function handleCheckout() {
  isCheckingOut.value = true
  await router.push({
    name: 'username-buying-checkout',
    params: { username: authStore.user?.username }
  })
  isCheckingOut.value = false
}

onMounted(async () => {
  try {
    isLoading.value = true
    error.value = null

    guestCart.loadCart()

    if (authStore.isAuthenticated) {
      cartStore.setGuestMode(false)
      await fetchCart()
    } else {
      cartStore.setGuestMode(true)
      cartStore.setItems(guestCart.items.value as any)
    }
  } catch (err) {
    console.error('Failed to load cart:', err)
    error.value = 'Failed to load cart. Please try again.'
  } finally {
    isLoading.value = false
  }
})
</script>
