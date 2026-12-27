<template>
  <div class="min-w-0">
    <template v-if="isLoading">
      <UiSkeleton height="1.5rem" class="mb-5 w-2/3" />
      <UiSkeleton height="2.5rem" class="mb-3 w-4/5" />
      <UiSkeleton height="1rem" class="mb-6 w-1/2" />
      <UiSkeleton height="7rem" class="mb-4 w-full" />
      <UiSkeleton height="3rem" class="w-full" />
    </template>
    <template v-else-if="product">
      <UiBreadcrumbs :model="breadcrumbItems" />

      <div class="mt-5 space-y-4">
        <div>
          <h1 class="text-2xl font-semibold tracking-tight text-content sm:text-3xl">
            {{ product.name || 'Product' }}
          </h1>
          <p v-if="product.user?.name" class="mt-2 text-sm text-content-muted">
            Sold by <span class="font-medium text-content">{{ product.user.name }}</span>
          </p>
        </div>

        <a
          href="#reviews"
          class="inline-flex w-fit flex-wrap items-center gap-2 rounded-ui-sm text-sm text-content-muted transition-colors duration-ui hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          :aria-label="reviewLinkLabel"
        >
          <template v-if="reviewCount && rating > 0">
            <ProductsReviewStars :review="rating" />
            <span class="font-medium text-content">{{ rating.toFixed(1) }}</span>
          </template>
          <span v-if="reviewCount">
            {{ reviewCount }} review{{ reviewCount === 1 ? '' : 's' }}
          </span>
          <span v-else>No reviews yet · Be the first to review</span>
        </a>

        <div v-if="visibleLocations.length" class="flex items-start gap-2 text-sm">
          <UiIcon name="map-pin" size="sm" class="mt-0.5 shrink-0 text-content-muted" />
          <div class="flex min-w-0 flex-wrap items-center gap-2" :title="allLocationNames">
            <span class="text-content-muted">Rooms</span>
            <UiBadge v-for="location in visibleLocations" :key="location.id || location.name" severity="secondary" size="small">
              {{ location.name }}
            </UiBadge>
            <UiBadge
              v-if="extraLocationsCount"
              severity="secondary"
              size="small"
              :aria-label="`Also available in ${extraLocationNames}`"
              :title="extraLocationNames"
            >
              +{{ extraLocationsCount }} more
            </UiBadge>
          </div>
        </div>
      </div>

      <section class="mt-6 rounded-ui border border-ui-border bg-surface p-4 sm:p-5" aria-label="Purchase options">
        <!-- Variant Selector -->
        <div v-if="variants.length > 0" class="mb-5 border-b border-ui-border pb-5">
          <div class="mb-2.5 flex items-center justify-between gap-2">
            <span class="text-xs font-semibold uppercase tracking-wide text-content-muted">Options</span>
            <span v-if="activeVariant" class="text-xs font-medium text-content">
              {{ activeVariant.name }}
            </span>
          </div>
          <div class="flex flex-wrap gap-2" role="radiogroup" aria-label="Product options">
            <button
              v-for="variant in variants"
              :key="variant.id"
              type="button"
              role="radio"
              :aria-checked="activeVariant?.id === variant.id"
              :class="[
                'inline-flex items-center gap-2 rounded-ui-sm border px-3 py-2 text-left text-xs transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                activeVariant?.id === variant.id
                  ? 'border-brand bg-brand/10 text-content ring-1 ring-brand'
                  : 'border-ui-border bg-surface text-content hover:border-ui-border-strong',
                !isVariantPurchasable(variant) ? 'opacity-60' : ''
              ]"
              @click="selectVariant(variant.id)"
            >
              <span
                v-if="getVariantSwatchHex(variant)"
                class="h-3.5 w-3.5 shrink-0 rounded-full border border-ui-border"
                :style="{ backgroundColor: getVariantSwatchHex(variant) }"
              />
              <span class="font-medium">{{ variant.name }}</span>
              <span class="text-content-muted">₦{{ formatPrice(variant.price) }}</span>
              <span v-if="!isVariantPurchasable(variant)" class="text-[11px] text-status-danger">
                Out of stock
              </span>
            </button>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
            <p class="text-2xl font-semibold text-content sm:text-3xl">
              ₦{{ formatPrice(displayPrice) }}
            </p>
            <p v-if="hasDiscount" class="text-sm text-content-muted line-through">
              ₦{{ formatPrice(previousPrice) }}
            </p>
          </div>
          <UiBadge v-if="hasDiscount" severity="danger" size="normal">Sale</UiBadge>
        </div>

        <p
          class="mt-3 text-sm"
          :class="availabilityClass"
          role="status"
        >
          {{ availabilityLabel }}
          <span v-if="canPurchase && effectiveManageStock && maxQuantity > 5" class="text-content-muted">
            · {{ maxQuantity }} available
          </span>
        </p>

        <form @submit.prevent="handleAddToCart" class="mt-4 grid gap-3 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-end">
          <FormQuantityInput
            v-model="quantity"
            label="Quantity"
            :max="maxQuantity"
            :disabled="!canPurchase || isAddingToCart"
          />
          <FormButton
            :loading="isAddingToCart"
            :disabled="!canPurchase || (variants.length > 0 && !activeVariant)"
            loading-text="Adding to cart..."
            size="lg"
            class="w-full"
          >
            <UiIcon name="cart" size="sm" />
            Add to cart
          </FormButton>
        </form>
      </section>
    </template>
  </div>
</template>
<script setup>
import { ref, computed, watch } from 'vue'
import { useCartApi } from '~/composables/useCartApi'
import { useAppToast } from '~/utils/toastify'
import {
  getVariantMaxQuantity,
  isVariantPurchasable,
  normalizeVariant,
  normalizeVariantsList
} from '~/utils/variants'
import ProductsReviewStars from '~/components/Products/Review/Stars.vue'

const props = defineProps({
  product: Object,
  selectedVariant: {
    type: Object,
    default: null
  },
  isLoading: Boolean
});

const emit = defineEmits(['select-variant'])

const { addToCart } = useCartApi()
const toast = useAppToast()

const quantity = ref(1)
const isAddingToCart = ref(false)
const rating = computed(() => {
  const value = Number(
    props.product?.review_summary?.overall_rating ??
    props.product?.rating ??
    props.product?.average_rating ??
    0
  )
  return Number.isFinite(value) ? Math.min(5, Math.max(0, value)) : 0
})
const reviewCount = computed(() => {
  const value = Number(
    props.product?.review_summary?.review_count ??
    props.product?.review_count ??
    props.product?.reviews_count ??
    0
  )
  return Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0
})
const locations = computed(() =>
  Array.isArray(props.product?.locations) ? props.product.locations.filter(location => location?.name) : []
)
const visibleLocations = computed(() => locations.value.slice(0, 3))
const extraLocationsCount = computed(() => Math.max(0, locations.value.length - visibleLocations.value.length))
const allLocationNames = computed(() => locations.value.map(location => location.name).join(', '))
const extraLocationNames = computed(() => locations.value.slice(3).map(location => location.name).join(', '))
const variants = computed(() => normalizeVariantsList(props.product?.variants || []))
const activeVariant = computed(() => {
  if (props.selectedVariant) {
    return normalizeVariant(props.selectedVariant) || props.selectedVariant
  }
  return variants.value[0] || null
})

function selectVariant(variantId) {
  emit('select-variant', variantId)
}

function getVariantSwatchHex(variant) {
  const attrWithHex = (variant?.attributes || []).find(attr => attr?.value?.representation?.hex)
  return attrWithHex?.value?.representation?.hex || null
}

const currentPrice = computed(() => {
  const sourcePrice = activeVariant.value ? activeVariant.value.price : props.product?.price
  const value = Number(sourcePrice)
  return Number.isFinite(value) ? value : 0
})
const displayPrice = computed(() => currentPrice.value)
const previousPrice = computed(() => {
  if (activeVariant.value) {
    const value = Number(activeVariant.value.previous_price)
    return Number.isFinite(value) ? value : 0
  }
  const value = Number(props.product?.previous_price)
  return Number.isFinite(value) ? value : 0
})
const hasDiscount = computed(() => previousPrice.value > currentPrice.value)
const effectiveManageStock = computed(() => {
  if (activeVariant.value) return Boolean(activeVariant.value.manage_stock)
  return Boolean(props.product?.manage_stock)
})
const maxQuantity = computed(() => {
  if (activeVariant.value) {
    return getVariantMaxQuantity(activeVariant.value)
  }
  if (!props.product?.manage_stock) return null
  const stock = Number(props.product.stock_quantity)
  return Number.isFinite(stock) ? Math.max(0, Math.floor(stock)) : 0
})
const isUnavailable = computed(() => {
  if (props.product?.status && props.product.status !== 'active') return true
  if (activeVariant.value) {
    return !isVariantPurchasable(activeVariant.value)
  }
  return (
    props.product?.is_available === false ||
    ['unavailable', 'out_of_stock'].includes(props.product?.stock_status) ||
    (props.product?.manage_stock && maxQuantity.value === 0)
  )
})
const canPurchase = computed(() => !isUnavailable.value)
const availabilityLabel = computed(() => {
  if (
    (props.product?.status && props.product.status !== 'active') ||
    props.product?.is_available === false ||
    props.product?.stock_status === 'unavailable' ||
    activeVariant.value?.is_available === false ||
    activeVariant.value?.stock_status === 'unavailable'
  ) {
    return 'This product is currently unavailable'
  }
  if (isUnavailable.value) return 'Out of stock'
  if (!effectiveManageStock.value) return 'Available'
  if (maxQuantity.value <= 5) return `Only ${maxQuantity.value} left in stock`
  return 'In stock'
})
const availabilityClass = computed(() => {
  if (!canPurchase.value) return 'text-status-danger'
  if (effectiveManageStock.value && maxQuantity.value !== null && maxQuantity.value <= 5) return 'text-status-warning'
  return 'text-status-success'
})
const reviewLinkLabel = computed(() => {
  if (!reviewCount.value) return 'No reviews yet. Be the first to review'
  return rating.value > 0
    ? `${rating.value.toFixed(1)} out of 5 stars, ${reviewCount.value} customer reviews`
    : `${reviewCount.value} customer reviews`
})

watch(maxQuantity, (stock) => {
  if (stock !== null && stock > 0 && quantity.value > stock) {
    quantity.value = stock
  }
})

const breadcrumbItems = computed(() => {
  if (!props.product) return []

  const items = []

  // Add category if available
  if (props.product.category?.name) {
    items.push({
      label: props.product.category.name,
      route: {
        path: '/marketplace/products',
        query: {
          category_id: props.product.category.id,
          category: props.product.category.slug
        }
      }
    })
  }

  // Add subcategory if available
  if (props.product.subcategory?.name) {
    items.push({
      label: props.product.subcategory.name,
      route: {
        path: '/marketplace/products',
        query: {
          ...(props.product.category?.id && { category_id: props.product.category.id }),
          ...(props.product.category?.slug && { category: props.product.category.slug }),
          ...(props.product.subcategory?.slug && { subcategory: props.product.subcategory.slug })
        }
      }
    })
  }

  // Add current product as active item
  items.push({
    label: props.product.name,
    active: true
  })

  return items
})

function formatPrice(value) {
  const amount = Number(value)
  return new Intl.NumberFormat('en-NG', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  }).format(Number.isFinite(amount) ? amount : 0)
}

async function handleAddToCart() {
  if (!props.product?.id) {
    toast.error('Product information is missing')
    return
  }
  if (!canPurchase.value) return
  if (variants.value.length > 0 && !activeVariant.value) {
    toast.error('Please select a product option first')
    return
  }
  if (maxQuantity.value !== null) {
    quantity.value = Math.min(quantity.value, maxQuantity.value)
  }

  isAddingToCart.value = true
  const startedAt = Date.now()
  try {
    const cartProductSnapshot = activeVariant.value
      ? {
          ...props.product,
          _selectedVariant: activeVariant.value
        }
      : props.product
    await addToCart(props.product.id, quantity.value, activeVariant.value?.id, cartProductSnapshot)
    quantity.value = 1
  } catch (error) {
    console.error('Error adding to cart:', error)
  } finally {
    const remainingTime = 300 - (Date.now() - startedAt)
    if (remainingTime > 0) {
      await new Promise(resolve => setTimeout(resolve, remainingTime))
    }
    isAddingToCart.value = false
  }
}
</script>