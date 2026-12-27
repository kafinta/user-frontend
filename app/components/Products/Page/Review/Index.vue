<template>
  <div class="py-4">
    <template v-if="isLoading">
      <UiSkeleton height="2rem" class="mb-3 w-1/2" />
      <div class="grid gap-4 md:grid-cols-2">
        <UiSkeleton v-for="i in 2" :key="i" height="9rem" />
      </div>
      <UiSkeleton height="8rem" class="mt-4 w-full" />
    </template>
    <template v-else>
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h2 class="text-xl font-semibold text-content">Customer reviews</h2>
        <UiBadge v-if="reviewCount" severity="secondary" size="normal">
          {{ reviewCount }} review{{ reviewCount === 1 ? '' : 's' }}
        </UiBadge>
      </div>

      <div v-if="reviewCount === 0" class="mt-4 rounded-ui border border-ui-border bg-surface p-5 sm:p-6">
        <div class="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
          <div class="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-brand/20 bg-brand/10 text-brand">
            <UiIcon name="messages" size="md" />
          </div>
          <div>
            <h3 class="font-semibold text-content">No customer reviews yet</h3>
            <p class="mt-1 max-w-2xl text-sm leading-6 text-content-muted">
              After purchasing and receiving this product, you can share your experience and help other shoppers decide.
            </p>
          </div>
        </div>
      </div>

      <template v-else>
        <div class="mt-4 grid gap-4 lg:grid-cols-[minmax(15rem,0.75fr)_minmax(0,1.25fr)]">
          <section class="rounded-ui border border-ui-border bg-surface p-5" aria-label="Overall product rating">
            <p class="text-sm font-medium text-content-muted">Average rating</p>
            <div class="mt-3 flex items-baseline gap-2">
              <span class="text-4xl font-semibold tracking-tight text-content">
                {{ hasAverageRating ? averageRatingLabel : '—' }}
              </span>
              <span class="text-sm text-content-muted">out of 5</span>
            </div>
            <ProductsReviewStars v-if="hasAverageRating" class="mt-2" :review="averageRating" />
            <p class="mt-3 text-sm text-content-muted">
              Based on {{ reviewCount }} review{{ reviewCount === 1 ? '' : 's' }}
            </p>
          </section>

          <section v-if="reviewItems.length" class="rounded-ui border border-ui-border bg-surface p-5" aria-labelledby="rating-breakdown-heading">
            <h3 id="rating-breakdown-heading" class="text-sm font-semibold text-content">Rating breakdown</h3>
            <div class="mt-3 grid gap-2">
              <div v-for="band in distribution" :key="band.rating" class="grid grid-cols-[2.5rem_minmax(0,1fr)_2.5rem] items-center gap-3">
                <span class="flex items-center gap-1 text-sm text-content">
                  {{ band.rating }}
                  <UiIcon name="star" size="xs" class="text-brand fill-current" />
                </span>
                <div class="h-2 overflow-hidden rounded-full border border-ui-border bg-surface-muted">
                  <div :style="{ width: `${band.percentage}%` }" class="h-full rounded-full bg-brand"></div>
                </div>
                <span class="text-right text-xs text-content-muted">{{ band.count }}</span>
              </div>
            </div>
          </section>

          <div v-else class="flex items-center rounded-ui border border-ui-border bg-surface-muted p-5 text-sm leading-6 text-content-muted">
            Review details are temporarily unavailable.
          </div>
        </div>

        <section v-if="aspectBreakdown.length" class="mt-4 rounded-ui border border-ui-border bg-surface p-5" aria-labelledby="review-aspects-heading">
          <h3 id="review-aspects-heading" class="text-sm font-semibold text-content">What buyers rated</h3>
          <ProductsPageReviewBreakdown class="mt-4" :breakdown="aspectBreakdown" />
        </section>

        <section v-if="reviewItems.length" class="mt-4 divide-y divide-ui-border rounded-ui border border-ui-border bg-surface px-4 sm:px-5" aria-label="Written customer reviews">
          <div v-for="review in reviewItems" :key="review.id" class="py-4 first:pt-4 last:pb-4">
            <ProductsReviewItem
              :review="Number(review.overall_rating || 0)"
              :text="review.comment || 'No comment provided.'"
              :reviewer="review.user?.username || review.reviewer?.name || 'Verified buyer'"
              :date="review.created_at ? new Date(review.created_at).toLocaleDateString() : new Date().toLocaleDateString()"
              :verified-purchase="Boolean(review.verified_purchase)"
              :review-data="review"
              :product="product"
              @updated="$emit('updated')"
            />
          </div>
        </section>

        <div v-if="pagination && pagination.last_page > 1" class="mt-4 flex justify-center">
          <UiPagination
            :current-page="pagination.current_page"
            :total-pages="pagination.last_page"
            @page-changed="$emit('page-changed', $event)"
          />
        </div>
      </template>
    </template>
  </div>
</template>
<script setup>
import { computed } from 'vue';
import UiSkeleton from '~/components/Ui/Skeleton/Index.vue';
import ProductsReviewStars from '~/components/Products/Review/Stars.vue';
import ProductsPageReviewBreakdown from '~/components/Products/Page/Review/Breakdown.vue';
import ProductsReviewItem from '~/components/Products/Review/Item.vue';

const props = defineProps({
  product: {
    type: Object,
    default: null
  },
  reviews: {
    type: Array,
    default: () => []
  },
  pagination: {
    type: Object,
    default: null
  },
  isLoading: Boolean
});

defineEmits(['updated', 'page-changed']);

// The product payload carries an aggregate under review_summary; the review
// list itself is fetched separately and passed in as `reviews`.
const summary = computed(() => props.product?.review_summary || {});

const averageRating = computed(() => {
  const value = Number(summary.value.overall_rating ?? props.product?.rating ?? 0);
  return Number.isFinite(value) ? Math.min(5, Math.max(0, value)) : 0;
});

const averageRatingLabel = computed(() => averageRating.value.toFixed(1));
const hasAverageRating = computed(() => averageRating.value > 0);

const reviewItems = computed(() => {
  if (Array.isArray(props.reviews) && props.reviews.length) return props.reviews;
  if (Array.isArray(props.product?.latest_reviews)) return props.product.latest_reviews;
  return [];
});

// Prefer the aggregate, but let a freshly submitted review show immediately
// even when the product payload has not been refetched.
const reviewCount = computed(() => {
  const value = Number(summary.value.review_count || 0);
  return Math.max(Number.isFinite(value) ? value : 0, reviewItems.value.length);
});

// Distribution is derived from the loaded reviews rather than assumed.
const distribution = computed(() => {
  const bands = [5, 4, 3, 2, 1].map(rating => ({ rating, count: 0 }));
  for (const review of reviewItems.value) {
    const rounded = Math.round(Number(review.overall_rating || review.rating || 0));
    const band = bands.find(item => item.rating === rounded);
    if (band) band.count += 1;
  }
  const total = reviewItems.value.length || 1;
  return bands.map(band => ({
    rating: band.rating,
    count: band.count,
    percentage: Math.round((band.count / total) * 100)
  }));
});

// Aspect averages for the breakdown circles.
const aspectBreakdown = computed(() => {
  const aspects = [
    { id: 1, key: 'value_for_money', title: 'Value for Money' },
    { id: 2, key: 'true_to_description', title: 'True to Description' },
    { id: 3, key: 'product_quality', title: 'Product Quality' },
    { id: 4, key: 'shipping', title: 'Shipping' }
  ];
  if (!reviewItems.value.length) return [];
  return aspects
    .map(aspect => {
      const values = reviewItems.value
        .map(review => Number(review[aspect.key] || 0))
        .filter(value => value > 0);
      const average = values.length
        ? values.reduce((total, value) => total + value, 0) / values.length
        : 0;
      return {
        id: aspect.id,
        title: aspect.title,
        value: Math.round(average * 10) / 10
      };
    })
    .filter(aspect => aspect.value > 0);
});
</script>
