<template>
  <LayoutsMarketplace>
    <Container :addTopBottomPadding="false" class="py-8 sm:py-10">
      <div v-if="isLoading || product" class="relative mb-10 grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-10">
        <div class="min-w-0">
          <ProductsPageCarousel :product="product" :isLoading="isLoading" class="relative lg:sticky lg:top-24" />
        </div>
        <div class="min-w-0">
          <ProductsPageDetails :product="product" :isLoading="isLoading" />
        </div>
      </div>

      <div v-if="isLoading || product" class="w-full">
        <nav aria-label="Jump to product information" class="mb-8 border-y border-ui-border py-3">
          <ul class="flex list-none gap-2 overflow-x-auto p-0">
            <li v-for="section in productSections" :key="section.id" class="shrink-0">
              <a
                :href="`#${section.id}`"
                class="inline-flex min-h-10 items-center rounded-ui-sm border border-ui-border px-3 py-2 text-sm font-medium text-content-muted transition-colors duration-ui hover:border-brand hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                {{ section.label }}
              </a>
            </li>
          </ul>
        </nav>

        <div class="grid gap-6">
          <div id="product-description" class="scroll-mt-24" tabindex="-1">
            <ProductsPageDescription :product="product" :isLoading="isLoading" />
          </div>
          <div id="product-specifications" class="scroll-mt-24" tabindex="-1">
            <ProductsPageSpecifications :product="product" :attributes="attributes" :isLoading="isLoading" />
          </div>
        </div>
      </div>

      <section v-if="isLoading || product" id="reviews" class="scroll-mt-24 py-6" tabindex="-1">
        <ProductsPageReview :product="product" :reviews="reviews" :isLoading="isLoading" />
        <ProductsPageReviewForm
          v-if="product?.id && authStore.isAuthenticated && !isLoading"
          :product-id="product.id"
          @submitted="onReviewSubmitted"
        />
      </section>

      <div v-if="error" class="py-10">
        <UiResponse
          status="error"
          title="Unable to load product"
          :description="error"
          action-label="Browse products"
          @action="router.push({ name: 'marketplace-products' })"
        />
      </div>
      <div v-else-if="!isLoading && !product" class="py-10">
        <UiResponse
          status="warning"
          title="Product not found"
          description="This product may have been removed or the link may be invalid."
          action-label="Browse products"
          @action="router.push({ name: 'marketplace-products' })"
        />
      </div>
    </Container>
  </LayoutsMarketplace>
</template>
<script setup>
import { ref, onMounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useProductsApi } from '~/composables/useProductsApi';
import { useAuthStore } from '~/stores/auth';

const productSections = [
  { id: 'product-description', label: 'Description' },
  { id: 'product-specifications', label: 'Specifications' },
  { id: 'reviews', label: 'Reviews' }
];

const product = ref(null);
const attributes = ref([]);
const reviews = ref([]);
const isLoading = ref(true);
const error = ref('');

const route = useRoute();
const router = useRouter();
const { getProductBySlug } = useProductsApi();
const authStore = useAuthStore();

async function loadReviews(productId) {
  try {
    const reviewRes = await useCustomFetch(`/api/products/${productId}/reviews`, { method: 'GET' });
    const payload = reviewRes?.reviews ? reviewRes : (reviewRes?.data ?? {});
    reviews.value = Array.isArray(payload.reviews) ? payload.reviews : [];
  } catch (e) {
    reviews.value = [];
  }
}

async function onReviewSubmitted() {
  if (!product.value?.id) return;
  await loadReviews(product.value.id);
  try {
    const res = await getProductBySlug(route.params.product);
    if (res && res.status === 'success' && res.data) {
      product.value = res.data;
    }
  } catch {
    // Keep existing product payload if summary refresh fails
  }
}

async function fetchProductAndAttributes(slug) {
  isLoading.value = true;
  error.value = '';
  product.value = null;
  attributes.value = [];
  reviews.value = [];
  try {
    const res = await getProductBySlug(slug);
    if (res && res.status === 'success' && res.data) {
      product.value = res.data;
      // Fetch attributes
      try {
        const attrRes = await useCustomFetch(`/api/products/${product.value.id}/attributes`, { method: 'GET' });
        if (attrRes && attrRes.status === 'success') {
          attributes.value = Array.isArray(attrRes.data) ? attrRes.data : (attrRes.data?.attributes || []);
        }
      } catch (e) {
        attributes.value = [];
      }

      // Reviews come from their own endpoint; the detail payload only carries a
      // summary, not the review list.
      await loadReviews(product.value.id);
    } else {
      error.value = res?.message || 'Product not found.';
    }
  } catch (e) {
    error.value = e?.data?.message || 'Product not found.';
  } finally {
    isLoading.value = false;
  }
}

onMounted(() => {
  fetchProductAndAttributes(route.params.product);
});

watch(() => route.params.product, (newSlug) => {
  if (newSlug) fetchProductAndAttributes(newSlug);
});
</script>