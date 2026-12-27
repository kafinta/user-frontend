<template>
  <div
    :class="compact
      ? 'relative grid grid-cols-[6rem_minmax(0,1fr)] gap-3 pb-4 border-b border-ui-border last:border-b-0'
      : 'relative grid grid-cols-[7rem_minmax(0,1fr)] sm:grid-cols-[10rem_minmax(0,1fr)_auto] gap-4 pb-5'"
  >
    <!-- Product Image -->
    <div class="w-full aspect-[4/3]">
      <img
        v-if="productImage"
        :src="productImage"
        :alt="item.product.name"
        class="w-full h-full object-cover rounded-ui"
      />
      <div v-else class="w-full h-full bg-surface-muted rounded-ui flex items-center justify-center">
        <UiIcon name="image" size="lg" class="text-content-muted" />
      </div>
    </div>

    <!-- Product Details -->
    <div :class="compact ? 'min-w-0 flex flex-col justify-between gap-3 pr-10' : 'min-w-0 flex flex-col justify-between gap-4 pr-12 sm:pr-0'">
      <div>
        <NuxtLink
          :to="`/marketplace/products/${item.product.slug}`"
          :class="compact
            ? 'text-content font-medium hover:text-brand transition-colors text-sm line-clamp-2'
            : 'text-content font-medium hover:text-brand transition-colors text-base sm:text-lg line-clamp-2'"
        >
          {{ item.product.name }}
        </NuxtLink>
        <p v-if="item.variant?.name" class="mt-1 text-xs text-content-muted">
          Option: {{ item.variant.name }}
        </p>
        <div class="text-brand font-semibold mt-2 text-sm sm:text-base">
          ₦{{ formatPrice(item.price ?? item.variant?.price ?? item.product.price) }}
        </div>
        <p v-if="availabilityMessage" class="mt-2 text-xs" :class="isUnavailable ? 'text-status-danger' : 'text-content-muted'" :role="isUnavailable ? 'alert' : 'status'">
          {{ availabilityMessage }}
        </p>
        <p v-if="error" class="mt-2 text-xs text-status-danger" role="alert">
          {{ error }}
        </p>
      </div>

      <!-- Quantity Input -->
      <FormQuantityInput
        v-model="quantity"
        size="sm"
        :max="maxQuantity"
        :disabled="isUnavailable"
        @update:modelValue="updateQuantity"
      />
    </div>

    <!-- Remove Button -->
    <button
      @click="removeItem"
      :disabled="isUpdating"
      class="absolute right-0 top-0 text-status-danger hover:underline text-xs font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors self-start justify-self-end sm:static sm:col-start-3 sm:row-start-1"
    >
      Remove
    </button>
  </div>
</template>

<script setup>
import { ref, computed, toRefs, watch } from 'vue'
import FormQuantityInput from '~/components/Form/QuantityInput.vue'
import { resolveBackendAssetUrl } from '~/utils/assetUrl'

const runtimeConfig = useRuntimeConfig()

const props = defineProps({
  item: {
    type: Object,
    required: true
  },
  compact: {
    type: Boolean,
    default: false
  },
  error: {
    type: String,
    default: ''
  }
})

const { compact } = toRefs(props)

const emit = defineEmits(['update-quantity', 'remove'])

const quantity = ref(props.item.quantity)
const isUpdating = ref(false)

watch(() => [props.item.quantity, props.item.max_quantity, props.error], () => {
  quantity.value = props.item.quantity
})

const maxQuantity = computed(() =>
  typeof props.item.max_quantity === 'number' ? props.item.max_quantity : null
)
const isUnavailable = computed(() =>
  props.item.is_available === false ||
  props.item.stock_status === 'out_of_stock' ||
  props.item.stock_status === 'unavailable' ||
  maxQuantity.value === 0
)
const availabilityMessage = computed(() => {
  if (props.item.is_available === false || props.item.stock_status === 'unavailable') {
    return 'This product is unavailable. Remove it from your cart to continue.'
  }
  if (props.item.stock_status === 'out_of_stock' || maxQuantity.value === 0) {
    return 'This product is out of stock. Remove it from your cart to continue.'
  }
  if (maxQuantity.value !== null && props.item.quantity > maxQuantity.value) {
    return `Only ${maxQuantity.value} available. Reduce the quantity to continue.`
  }
  if (props.item.stock_status === 'low_stock') {
    return maxQuantity.value !== null
      ? `Only ${maxQuantity.value} available.`
      : 'This product is low in stock.'
  }
  return ''
})

const productImage = computed(() => {
  const variantImages = props.item.variant?.images
  if (Array.isArray(variantImages) && variantImages.length > 0) {
    const image = variantImages[0]
    return resolveBackendAssetUrl(image.path || image.url, runtimeConfig.public.base_url)
  }
  if (props.item.product.images && props.item.product.images.length > 0) {
    const image = props.item.product.images[0]
    return resolveBackendAssetUrl(image.path || image.url, runtimeConfig.public.base_url)
  }
  return null
})

function formatPrice(price) {
  return new Intl.NumberFormat('en-NG').format(price)
}

function updateQuantity() {
  if (maxQuantity.value !== null && quantity.value > maxQuantity.value) {
    quantity.value = maxQuantity.value
  }
  if (quantity.value !== props.item.quantity) {
    isUpdating.value = true
    try {
      emit('update-quantity', props.item.id, quantity.value)
    } finally {
      isUpdating.value = false
    }
  }
}

function removeItem() {
  emit('remove', props.item.id)
}
</script>
