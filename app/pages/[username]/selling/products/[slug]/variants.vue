<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useProductsApi } from '~/composables/useProductsApi'
import { fetchProductAttributeSchema } from '~/composables/useProductAttributeSchema'
import { useVariantsApi, type VariantAttributeInput } from '~/composables/useVariantsApi'
import { useAppToast } from '~/utils/toastify'
import { resolveBackendAssetUrl } from '~/utils/assetUrl'
import type { ProductVariant } from '~/utils/variants'

definePageMeta({
  middleware: ['auth'],
  requiresAuth: true,
  requiresVerification: true,
  requiresSeller: true
})

useHead({
  title: 'Product Variants | Kafinta',
  meta: [
    { name: 'description', content: 'Create and manage product variants and variant images on Kafinta' }
  ]
})

interface OptionAttribute {
  id: number
  name: string
  is_variant_generator?: boolean
  values: Array<{ id: number; name: string }>
}

const route = useRoute()
const router = useRouter()
const runtimeConfig = useRuntimeConfig()
const toast = useAppToast()
const { getProductBySlug } = useProductsApi()
const {
  fetchProductVariants,
  createVariant,
  updateVariant,
  deleteVariant,
  uploadVariantImages,
  deleteVariantImage
} = useVariantsApi()

const username = computed(() => String(route.params.username || 'user'))
const productSlug = computed(() => String(route.params.slug || ''))

const product = ref<any>(null)
const variants = ref<ProductVariant[]>([])
const optionAttributes = ref<OptionAttribute[]>([])
const isInitialLoad = ref(true)
const loadError = ref('')

const editingVariantId = ref<number | null>(null)
const showForm = ref(false)
const isSaving = ref(false)
const formError = ref('')
const fieldErrors = reactive<Record<string, string>>({})
const selectedAttributeValues = reactive<Record<number, string>>({})
const nameManuallyEdited = ref(false)

const variantForm = reactive({
  name: '',
  price: '',
  manage_stock: true,
  stock_quantity: '0'
})

const confirmDeleteId = ref<number | null>(null)
const deletingVariantId = ref<number | null>(null)

const activeImageVariantId = ref<number | null>(null)
const uploadingImagesForId = ref<number | null>(null)
const deletingImageId = ref<string | number | null>(null)

const hasOptionAttributes = computed(() => optionAttributes.value.length > 0)

function resolveImageUrl(img: { path?: string; url?: string }) {
  return resolveBackendAssetUrl(img.url || img.path || '', runtimeConfig.public.base_url)
}

function formatPrice(value: number | string) {
  return new Intl.NumberFormat('en-NG').format(Number(value) || 0)
}

function resetForm() {
  editingVariantId.value = null
  nameManuallyEdited.value = false
  variantForm.name = ''
  variantForm.price = product.value?.price ? String(product.value.price) : ''
  variantForm.manage_stock = true
  variantForm.stock_quantity = '0'
  Object.keys(selectedAttributeValues).forEach(key => {
    delete selectedAttributeValues[Number(key)]
  })
  Object.keys(fieldErrors).forEach(key => {
    delete fieldErrors[key]
  })
  formError.value = ''
}

function openCreateForm() {
  resetForm()
  showForm.value = true
}

function openEditForm(variant: ProductVariant) {
  resetForm()
  editingVariantId.value = variant.id
  nameManuallyEdited.value = true
  variantForm.name = variant.name
  variantForm.price = String(variant.price)
  variantForm.manage_stock = Boolean(variant.manage_stock)
  variantForm.stock_quantity = String(variant.stock_quantity ?? 0)
  variant.attributes.forEach(attr => {
    if (attr.value?.id) {
      selectedAttributeValues[attr.id] = String(attr.value.id)
    }
  })
  showForm.value = true
}

function onAttributeSelect(attributeId: number, valueId: string) {
  if (valueId) {
    selectedAttributeValues[attributeId] = valueId
  } else {
    delete selectedAttributeValues[attributeId]
  }

  if (!nameManuallyEdited.value) {
    const parts = optionAttributes.value
      .map(attr => {
        const chosenId = Number(selectedAttributeValues[attr.id])
        const match = attr.values.find(v => Number(v.id) === chosenId)
        return match?.name || ''
      })
      .filter(Boolean)

    if (parts.length > 0) {
      variantForm.name = parts.join(' / ')
    }
  }
}

function buildAttributesPayload(): VariantAttributeInput[] {
  const list: VariantAttributeInput[] = []
  for (const attr of optionAttributes.value) {
    const val = Number(selectedAttributeValues[attr.id])
    if (Number.isFinite(val) && val > 0) {
      list.push({ attribute_id: attr.id, value_id: val })
    }
  }
  return list
}

function validateForm(): boolean {
  Object.keys(fieldErrors).forEach(key => delete fieldErrors[key])
  formError.value = ''

  if (!variantForm.name.trim()) {
    fieldErrors.name = 'Variant name is required.'
  }

  const price = Number(variantForm.price)
  if (!Number.isFinite(price) || price <= 0) {
    fieldErrors.price = 'Price must be greater than zero.'
  }

  if (variantForm.manage_stock) {
    const stock = Number(variantForm.stock_quantity)
    if (!Number.isFinite(stock) || stock < 0 || !Number.isInteger(stock)) {
      fieldErrors.stock_quantity = 'Stock quantity must be zero or a positive whole number.'
    }
  }

  if (buildAttributesPayload().length === 0) {
    fieldErrors.attributes = 'Select at least one attribute option for this variant.'
  }

  return Object.keys(fieldErrors).length === 0
}

async function refreshVariants() {
  if (!product.value?.id) return
  variants.value = await fetchProductVariants(product.value.id)
}

async function submitVariant() {
  if (!product.value?.id || isSaving.value) return
  if (!validateForm()) return

  isSaving.value = true
  formError.value = ''
  try {
    const payload = {
      name: variantForm.name.trim(),
      price: Number(variantForm.price),
      manage_stock: Boolean(variantForm.manage_stock),
      ...(variantForm.manage_stock ? { stock_quantity: Math.floor(Number(variantForm.stock_quantity) || 0) } : {}),
      attributes: buildAttributesPayload()
    }

    if (editingVariantId.value) {
      await updateVariant(editingVariantId.value, payload)
    } else {
      await createVariant(product.value.id, payload)
    }

    await refreshVariants()
    showForm.value = false
    resetForm()
  } catch (err: any) {
    formError.value = err?.data?.message || err?.message || 'Unable to save variant.'
  } finally {
    isSaving.value = false
  }
}

async function handleDeleteVariant(variantId: number) {
  if (deletingVariantId.value) return
  deletingVariantId.value = variantId
  try {
    await deleteVariant(variantId)
    confirmDeleteId.value = null
    if (activeImageVariantId.value === variantId) {
      activeImageVariantId.value = null
    }
    await refreshVariants()
  } catch (err: any) {
    toast.error(err?.data?.message || err?.message || 'Unable to delete variant.')
  } finally {
    deletingVariantId.value = null
  }
}

async function handleVariantFilesSelected(variantId: number, event: Event) {
  const input = event.target as HTMLInputElement
  const files = input.files ? Array.from(input.files) : []
  if (!files.length) return

  uploadingImagesForId.value = variantId
  try {
    await uploadVariantImages(variantId, files)
    await refreshVariants()
  } catch (err: any) {
    toast.error(err?.data?.message || err?.message || 'Unable to upload variant images.')
  } finally {
    uploadingImagesForId.value = null
    input.value = ''
  }
}

async function handleDeleteVariantImage(variantId: number, imageId: number | string) {
  if (deletingImageId.value) return
  deletingImageId.value = imageId
  try {
    await deleteVariantImage(variantId, imageId)
    await refreshVariants()
  } catch (err: any) {
    toast.error(err?.data?.message || err?.message || 'Unable to remove variant image.')
  } finally {
    deletingImageId.value = null
  }
}

async function loadPageData() {
  isInitialLoad.value = true
  loadError.value = ''
  try {
    const res = await getProductBySlug(productSlug.value)
    if (res?.status !== 'success' || !res.data) {
      loadError.value = res?.message || 'Product not found.'
      return
    }
    product.value = res.data

    const subcategoryId = Number(product.value.subcategory?.id || product.value.subcategory_id)
    if (subcategoryId) {
      const schema = await fetchProductAttributeSchema(subcategoryId)
      optionAttributes.value = (schema as any[])
        .filter(attr => Array.isArray(attr?.values) && attr.values.length > 0 && (!attr.value_type || attr.value_type === 'options'))
        .sort((a, b) => Number(Boolean(b.is_variant_generator)) - Number(Boolean(a.is_variant_generator)))
        .map(attr => ({
          id: Number(attr.id),
          name: String(attr.name || 'Attribute'),
          is_variant_generator: Boolean(attr.is_variant_generator),
          values: attr.values.map((v: any) => ({
            id: Number(v.id),
            name: String(v.name || '')
          }))
        }))
    } else {
      optionAttributes.value = []
    }

    await refreshVariants()
  } catch (err: any) {
    loadError.value = err?.data?.message || err?.message || 'Unable to load product variants.'
  } finally {
    isInitialLoad.value = false
  }
}

onMounted(loadPageData)
</script>

<template>
  <LayoutsDashboard mode="seller" page-title="Product Variants">
    <div class="mx-auto w-full max-w-4xl space-y-6">
      <!-- Top Bar -->
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <NuxtLink
            :to="{ name: 'username-selling-products', params: { username } }"
            class="inline-flex items-center gap-1.5 text-sm text-brand hover:underline"
          >
            <UiIcon name="arrow-left" size="xs" />
            Back to My Products
          </NuxtLink>
          <UiTypographyH2 class="mt-2">
            {{ product?.name ? `${product.name} — Variants` : 'Product Variants' }}
          </UiTypographyH2>
          <p class="mt-1 text-sm text-content-muted">
            Create size, finish, or color options with separate pricing, stock, and photos.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <UiButton
            variant="outline"
            size="sm"
            :to="`/${username}/selling/products/${productSlug}/edit`"
          >
            Edit Details
          </UiButton>
          <UiButton
            v-if="!isInitialLoad && product && hasOptionAttributes"
            variant="primary"
            size="sm"
            @click="openCreateForm"
          >
            <UiIcon name="plus" size="xs" />
            Add Variant
          </UiButton>
        </div>
      </div>

      <!-- Loading -->
      <div v-if="isInitialLoad" class="space-y-4" aria-label="Loading variants">
        <UiSkeleton height="6rem" />
        <UiSkeleton height="6rem" />
      </div>

      <!-- Error -->
      <UiResponse
        v-else-if="loadError"
        status="error"
        title="Unable to load variants"
        :description="loadError"
        action-label="Try again"
        @action="loadPageData"
      />

      <template v-else-if="product">
        <!-- Missing Option Attributes Notice -->
        <div
          v-if="!hasOptionAttributes"
          class="rounded-ui border border-ui-border bg-surface-muted p-5 text-sm text-content-muted"
        >
          This product's subcategory has no option-based attributes (such as Color or Size) defined for creating variants.
        </div>

        <!-- Create / Edit Variant Form -->
        <section
          v-if="showForm && hasOptionAttributes"
          aria-label="Variant editor"
          class="rounded-ui border border-ui-border bg-surface p-5 sm:p-6"
        >
          <div class="mb-4 flex items-center justify-between gap-3">
            <UiTypographyH3>
              {{ editingVariantId ? 'Edit Variant' : 'New Variant' }}
            </UiTypographyH3>
            <UiButton variant="ghost" size="sm" type="button" @click="showForm = false">
              <UiIcon name="close" size="xs" />
              Close
            </UiButton>
          </div>

          <div v-if="formError" class="mb-4 rounded-ui border border-status-danger/30 bg-status-danger/10 p-3 text-sm text-status-danger" role="alert">
            {{ formError }}
          </div>

          <form class="space-y-5" @submit.prevent="submitVariant">
            <!-- Attribute Options -->
            <div>
              <p class="mb-3 text-xs font-semibold uppercase tracking-wide text-content-muted">
                Option Attributes
              </p>
              <div class="grid gap-4 sm:grid-cols-2">
                <FormSelect
                  v-for="attr in optionAttributes"
                  :key="attr.id"
                  :label="attr.is_variant_generator ? `${attr.name} (Variant Option)` : attr.name"
                  :options="attr.values.map(v => ({ value: String(v.id), label: v.name }))"
                  :selectedOption="selectedAttributeValues[attr.id] || ''"
                  :placeholder="`Choose ${attr.name}`"
                  @update:selectedOption="val => onAttributeSelect(attr.id, String(val || ''))"
                />
              </div>
              <p v-if="fieldErrors.attributes" class="mt-2 text-xs text-status-danger" role="alert">
                {{ fieldErrors.attributes }}
              </p>
            </div>

            <!-- Variant Name & Price -->
            <div class="grid gap-4 sm:grid-cols-2">
              <FormInput
                label="Variant Name"
                placeholder="e.g. Walnut / Large"
                :inputValue="variantForm.name"
                :error="fieldErrors.name"
                @update:inputValue="val => { variantForm.name = String(val); nameManuallyEdited = true }"
              />
              <FormInput
                label="Variant Price (₦)"
                type="number"
                step="0.01"
                min="0"
                :inputValue="variantForm.price"
                :error="fieldErrors.price"
                @update:inputValue="val => { variantForm.price = String(val) }"
              />
            </div>

            <!-- Variant Stock -->
            <div class="grid items-start gap-4 sm:grid-cols-2">
              <FormCheckbox
                v-model="variantForm.manage_stock"
                label="Manage stock for this variant"
              />
              <FormInput
                v-if="variantForm.manage_stock"
                label="Stock Quantity"
                type="number"
                min="0"
                :inputValue="variantForm.stock_quantity"
                :error="fieldErrors.stock_quantity"
                @update:inputValue="val => { variantForm.stock_quantity = String(val) }"
              />
            </div>

            <div class="flex justify-end gap-3 pt-2">
              <UiButton type="button" variant="outline" size="md" :disabled="isSaving" @click="showForm = false">
                Cancel
              </UiButton>
              <UiButton type="submit" variant="primary" size="md" :loading="isSaving" loading-text="Saving...">
                {{ editingVariantId ? 'Save Changes' : 'Create Variant' }}
              </UiButton>
            </div>
          </form>
        </section>

        <!-- Existing Variants List -->
        <section v-if="variants.length > 0" aria-label="Configured variants" class="space-y-4">
          <div
            v-for="variant in variants"
            :key="variant.id"
            class="rounded-ui border border-ui-border bg-surface p-5"
          >
            <div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div class="flex min-w-0 items-start gap-4">
                <div class="h-16 w-16 shrink-0 overflow-hidden rounded-ui border border-ui-border bg-surface-muted flex items-center justify-center">
                  <img
                    v-if="variant.images.length > 0"
                    :src="resolveImageUrl(variant.images[0])"
                    :alt="variant.name"
                    class="h-full w-full object-cover"
                  >
                  <UiIcon v-else name="image" size="md" class="text-content-muted" />
                </div>
                <div class="min-w-0">
                  <p class="text-base font-semibold text-content">{{ variant.name }}</p>
                  <p class="mt-0.5 text-sm font-medium text-brand">₦{{ formatPrice(variant.price) }}</p>
                  <div class="mt-2 flex flex-wrap items-center gap-2">
                    <UiBadge
                      :severity="variant.manage_stock && variant.stock_quantity === 0 ? 'danger' : 'secondary'"
                      size="small"
                    >
                      {{ variant.manage_stock ? `Stock: ${variant.stock_quantity}` : 'Unlimited stock' }}
                    </UiBadge>
                    <UiBadge
                      v-for="attr in variant.attributes"
                      :key="attr.id"
                      severity="secondary"
                      size="small"
                    >
                      {{ attr.name }}: {{ attr.value?.name || attr.value?.custom_value }}
                    </UiBadge>
                  </div>
                </div>
              </div>

              <div class="flex flex-wrap items-center gap-2">
                <UiButton
                  type="button"
                  variant="outline"
                  size="sm"
                  @click="activeImageVariantId = activeImageVariantId === variant.id ? null : variant.id"
                >
                  <UiIcon name="image" size="xs" />
                  Images ({{ variant.images.length }})
                </UiButton>
                <UiButton type="button" variant="secondary" size="sm" @click="openEditForm(variant)">
                  <UiIcon name="edit" size="xs" />
                  Edit
                </UiButton>
                <UiButton
                  type="button"
                  variant="danger"
                  size="sm"
                  @click="confirmDeleteId = confirmDeleteId === variant.id ? null : variant.id"
                >
                  <UiIcon name="delete" size="xs" />
                  Delete
                </UiButton>
              </div>
            </div>

            <!-- Inline Delete Confirm -->
            <div
              v-if="confirmDeleteId === variant.id"
              class="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-ui border border-status-danger/30 bg-status-danger/10 p-3 text-sm text-status-danger"
            >
              <span>Delete "{{ variant.name }}"? This cannot be undone.</span>
              <div class="flex gap-2">
                <UiButton type="button" variant="ghost" size="sm" :disabled="deletingVariantId === variant.id" @click="confirmDeleteId = null">
                  Cancel
                </UiButton>
                <UiButton
                  type="button"
                  variant="danger"
                  size="sm"
                  :loading="deletingVariantId === variant.id"
                  loading-text="Deleting..."
                  @click="handleDeleteVariant(variant.id)"
                >
                  Confirm Delete
                </UiButton>
              </div>
            </div>

            <!-- Variant Images Manager -->
            <div
              v-if="activeImageVariantId === variant.id"
              class="mt-4 border-t border-ui-border pt-4"
            >
              <div class="mb-3 flex flex-wrap items-center justify-between gap-3">
                <p class="text-xs font-medium text-content-muted">Variant gallery photos</p>
                <label class="inline-flex cursor-pointer items-center gap-2 rounded-ui border border-ui-border bg-surface-muted px-3 py-1.5 text-xs font-medium text-content transition-colors hover:border-brand">
                  <UiIcon name="plus" size="xs" />
                  <span>{{ uploadingImagesForId === variant.id ? 'Uploading...' : 'Upload Images' }}</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    class="sr-only"
                    :disabled="uploadingImagesForId === variant.id"
                    @change="handleVariantFilesSelected(variant.id, $event)"
                  >
                </label>
              </div>

              <div v-if="variant.images.length > 0" class="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div
                  v-for="img in variant.images"
                  :key="img.id || img.url || img.path"
                  class="group relative aspect-[4/3] overflow-hidden rounded-ui border border-ui-border bg-surface-muted"
                >
                  <img :src="resolveImageUrl(img)" :alt="variant.name" class="h-full w-full object-cover">
                  <button
                    v-if="img.id"
                    type="button"
                    class="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-surface/90 text-status-danger shadow-ui-subtle transition-opacity hover:bg-surface disabled:opacity-50"
                    :disabled="deletingImageId === img.id"
                    aria-label="Remove variant image"
                    @click="handleDeleteVariantImage(variant.id, img.id)"
                  >
                    <UiIcon name="delete" size="xs" />
                  </button>
                </div>
              </div>
              <p v-else class="text-xs text-content-muted">
                No variant-specific photos uploaded yet. Product photos will be shown unless variant photos are added.
              </p>
            </div>
          </div>
        </section>

        <!-- Empty Variants State -->
        <div v-else-if="hasOptionAttributes && !showForm" class="flex flex-col items-center justify-center rounded-ui border border-dashed border-ui-border bg-surface px-6 py-12 text-center">
          <div class="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-surface-muted text-content-muted">
            <UiIcon name="layers" size="md" />
          </div>
          <UiTypographyH3>No variants configured</UiTypographyH3>
          <UiTypographyP class="mt-1 max-w-md text-sm text-content-muted">
            Add variants if this product is sold in multiple options (such as colors or sizes) with separate pricing or stock.
          </UiTypographyP>
          <UiButton variant="primary" size="sm" class="mt-5" @click="openCreateForm">
            <UiIcon name="plus" size="xs" />
            Add First Variant
          </UiButton>
        </div>
      </template>
    </div>
  </LayoutsDashboard>
</template>
