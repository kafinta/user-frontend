<template>
  <section id="write-review" class="mt-5 rounded-ui border border-ui-border bg-surface p-4 sm:p-5">
    <div class="flex items-start gap-3">
      <span class="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-brand/20 bg-brand/10 text-brand">
        <UiIcon name="star" size="sm" />
      </span>
      <div>
        <h3 class="text-base font-semibold text-content">Write a review</h3>
        <p class="mt-1 text-sm leading-6 text-content-muted">
          You can review this product once an order containing it has been delivered.
        </p>
      </div>
    </div>

    <form class="mt-4 space-y-3" @submit.prevent="submit">
      <div class="grid gap-3 sm:grid-cols-2">
        <div
          v-for="aspect in aspects"
          :key="aspect.key"
          class="rounded-ui-sm border border-ui-border bg-surface-muted p-3 sm:p-4"
        >
          <p :id="`rating-label-${aspect.key}`" class="text-sm font-medium text-content">
            {{ aspect.label }}
          </p>
          <div class="mt-2 flex items-center gap-1" role="radiogroup" :aria-labelledby="`rating-label-${aspect.key}`">
            <label
              v-for="n in 5"
              :key="n"
              class="cursor-pointer rounded-ui-sm focus-within:ring-2 focus-within:ring-brand focus-within:ring-offset-2 focus-within:ring-offset-surface"
              :class="{ 'cursor-not-allowed opacity-50': isSubmitting }"
              @mouseenter="hoveredRatings[aspect.key] = n"
              @mouseleave="hoveredRatings[aspect.key] = 0"
              @focusin="focusedRatings[aspect.key] = n"
              @focusout="focusedRatings[aspect.key] = 0"
            >
              <input
                v-model.number="ratings[aspect.key]"
                type="radio"
                class="sr-only"
                :name="aspect.key"
                :value="n"
                :aria-label="`${n} out of 5`"
                :disabled="isSubmitting"
              >
              <UiIcon
                name="star"
                size="md"
                :class="starClass(aspect.key, n)"
              />
            </label>
          </div>
        </div>
      </div>

      <div>
        <label for="review-comment" class="mb-2 block text-sm font-medium text-content">
          Comment <span class="font-normal text-content-muted">(optional)</span>
        </label>
        <textarea
          id="review-comment"
          v-model="comment"
          rows="3"
          maxlength="2000"
          :disabled="isSubmitting"
          placeholder="How was the product and the delivery?"
          class="w-full rounded-ui border border-ui-border bg-surface px-4 py-2.5 text-sm text-content outline-none transition-[border-color,box-shadow] duration-ui hover:border-ui-border-strong focus:border-brand focus-visible:ring-2 focus-visible:ring-brand/20"
        />
      </div>

      <p v-if="error" role="alert" class="text-sm text-status-danger">{{ error }}</p>
      <p v-if="submitted" role="status" class="text-sm text-status-success">
        Thank you — your review has been published.
      </p>

      <div class="flex flex-wrap items-center gap-3">
        <UiButton type="submit" :loading="isSubmitting" :disabled="!canSubmit" loading-text="Publishing...">
          Publish review
        </UiButton>
        <span class="text-xs text-content-muted">All four ratings are required.</span>
      </div>
    </form>
  </section>
</template>
<script setup>
import { computed, reactive, ref } from 'vue'

const props = defineProps({
  productId: {
    type: [Number, String],
    required: true
  }
})

const emit = defineEmits(['submitted'])

const aspects = [
  { key: 'value_for_money', label: 'Value for money' },
  { key: 'true_to_description', label: 'True to description' },
  { key: 'product_quality', label: 'Product quality' },
  { key: 'shipping', label: 'Shipping' }
]

const ratings = reactive({
  value_for_money: 0,
  true_to_description: 0,
  product_quality: 0,
  shipping: 0
})
const hoveredRatings = reactive({
  value_for_money: 0,
  true_to_description: 0,
  product_quality: 0,
  shipping: 0
})
const focusedRatings = reactive({
  value_for_money: 0,
  true_to_description: 0,
  product_quality: 0,
  shipping: 0
})
const comment = ref('')
const isSubmitting = ref(false)
const error = ref('')
const submitted = ref(false)
const toast = useAppToast()

const canSubmit = computed(() => aspects.every(aspect => ratings[aspect.key] >= 1))

function starClass(key, value) {
  const previewRating = hoveredRatings[key] || focusedRatings[key] || ratings[key]
  return value <= previewRating
    ? 'text-brand fill-current'
    : 'text-content-muted fill-none'
}

function resetForm() {
  for (const aspect of aspects) {
    ratings[aspect.key] = 0
    hoveredRatings[aspect.key] = 0
    focusedRatings[aspect.key] = 0
  }
  comment.value = ''
}

async function submit() {
  if (!canSubmit.value || isSubmitting.value) return

  isSubmitting.value = true
  error.value = ''
  submitted.value = false

  try {
    await useCustomFetch(`/api/products/${props.productId}/reviews`, {
      method: 'POST',
      body: {
        value_for_money: ratings.value_for_money,
        true_to_description: ratings.true_to_description,
        product_quality: ratings.product_quality,
        shipping: ratings.shipping,
        comment: comment.value.trim() || null
      }
    })

    submitted.value = true
    resetForm()
    toast.success('Review published')
    emit('submitted')
  } catch (err) {
    const data = err?.data || {}
    if (data.errors) {
      const first = Object.values(data.errors)[0]
      error.value = Array.isArray(first) ? String(first[0]) : String(first)
    } else {
      error.value = data.message || err?.message || 'Unable to submit your review.'
    }
  } finally {
    isSubmitting.value = false
  }
}
</script>
