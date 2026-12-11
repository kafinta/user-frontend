<template>
  <section class="rounded-ui border border-ui-border bg-surface p-5 sm:p-6">
    <template v-if="isLoading">
      <UiSkeleton height="3rem" class="mb-3 w-1/2" />
      <div class="grid gap-4 lg:grid-cols-3">
        <div class="space-y-3 lg:col-span-2">
          <div v-for="i in 6" :key="i" class="grid grid-cols-2 gap-4 rounded-ui-sm border border-ui-border p-4">
            <UiSkeleton height="1.5rem" />
            <UiSkeleton height="1.5rem" />
          </div>
        </div>
        <UiSkeleton height="12rem" class="hidden lg:block" />
      </div>
    </template>
    <template v-else>
      <h2 class="mb-4 text-lg font-semibold text-content">Product specifications</h2>
      <p v-if="!attributes?.length" class="rounded-ui-sm border border-ui-border bg-surface-muted p-4 text-sm text-content-muted">
        No specifications have been added for this product.
      </p>
      <div v-else class="grid gap-4 lg:grid-cols-3">
        <div class="max-w-4xl overflow-hidden rounded-ui border border-ui-border lg:col-span-2">
          <table class="w-full table-fixed border-collapse">
            <tbody>
              <tr v-for="(attr, index) in attributes" :key="attr.id" :class="index < attributes.length - 1 ? 'border-b border-ui-border' : ''">
                <th scope="row" class="w-2/5 border-r border-ui-border bg-surface-muted px-4 py-3 text-left text-sm font-medium text-content sm:px-5">
                  {{ attr.name }}
                </th>
                <td class="px-4 py-3 text-sm text-content-muted sm:px-5">
                  {{ attr.value?.custom_value ?? attr.value?.name ?? 'N/A' }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <aside class="flex flex-col justify-center rounded-ui border border-ui-border bg-surface-muted p-5" aria-label="About product specifications">
          <span class="mb-4 grid h-10 w-10 place-items-center rounded-full border border-brand/20 bg-brand/10 text-brand">
            <UiIcon name="layers" size="sm" />
          </span>
          <h3 class="text-sm font-semibold text-content">Seller-provided details</h3>
          <p class="mt-2 text-sm leading-6 text-content-muted">
            Compare these product attributes to make sure the item suits your needs.
          </p>
          <p class="mt-4 text-xs font-medium text-content-muted">
            {{ attributes.length }} specification{{ attributes.length === 1 ? '' : 's' }}
          </p>
        </aside>
      </div>
    </template>
  </section>
</template>
<script setup>
import UiSkeleton from '~/components/Ui/Skeleton/Index.vue';
const props = defineProps({
  product: Object,
  attributes: Array,
  isLoading: Boolean
});
</script>