<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useAuthStore } from '~/stores/auth'
import { useReviewsApi } from '~/composables/useReviewsApi'
import {
  canEditOrDeleteReview,
  canFlagReview,
  canReplyToReview,
  extractReviewErrorMessage,
  type ProductReview
} from '~/utils/reviews'

const props = withDefaults(defineProps<{
  review?: number
  text?: string
  reviewer?: string
  date?: string
  verifiedPurchase?: boolean
  reviewData?: ProductReview | null
  product?: Record<string, any> | null
}>(), {
  review: 0,
  text: 'No comment provided.',
  reviewer: 'Buyer',
  date: '',
  verifiedPurchase: false,
  reviewData: null,
  product: null
})

const emit = defineEmits<{
  (e: 'updated'): void
}>()

const authStore = useAuthStore()
const { updateReview, deleteReview, replyToReview, flagReview, voteHelpful } = useReviewsApi()

const isAdmin = computed(() => authStore.hasRole('admin'))
const isAuthenticated = computed(() => authStore.isAuthenticated)
const reviewId = computed(() => props.reviewData?.id ?? null)
const canModify = computed(() => canEditOrDeleteReview(props.reviewData, authStore.user, isAdmin.value))
const canReply = computed(() => canReplyToReview(props.reviewData, props.product, authStore.user, isAdmin.value))
const canFlag = computed(() => isAuthenticated.value && canFlagReview(props.reviewData, authStore.user))
const isVerifiedPurchase = computed(() =>
  props.reviewData?.verified_purchase !== undefined
    ? Boolean(props.reviewData.verified_purchase)
    : Boolean(props.verifiedPurchase)
)
const helpfulVotes = computed(() => Number(props.reviewData?.helpful_votes ?? 0))
const replies = computed(() => Array.isArray(props.reviewData?.replies) ? props.reviewData.replies : [])

const aspects = [
  { key: 'value_for_money', label: 'Value for money' },
  { key: 'true_to_description', label: 'True to description' },
  { key: 'product_quality', label: 'Product quality' },
  { key: 'shipping', label: 'Shipping' }
] as const

const isEditing = ref(false)
const isSavingEdit = ref(false)
const editComment = ref('')
const editRatings = reactive<Record<string, number>>({
  value_for_money: 5,
  true_to_description: 5,
  product_quality: 5,
  shipping: 5
})

const showDeleteConfirm = ref(false)
const isDeleting = ref(false)

const showReplyForm = ref(false)
const replyText = ref('')
const isSubmittingReply = ref(false)

const showFlagForm = ref(false)
const flagReason = ref('')
const isSubmittingFlag = ref(false)

const isVoting = ref(false)
const actionError = ref('')

function startEdit() {
  if (!props.reviewData) return
  actionError.value = ''
  showReplyForm.value = false
  showFlagForm.value = false
  editComment.value = props.reviewData.comment || ''
  editRatings.value_for_money = Number(props.reviewData.value_for_money) || Math.round(props.review) || 5
  editRatings.true_to_description = Number(props.reviewData.true_to_description) || Math.round(props.review) || 5
  editRatings.product_quality = Number(props.reviewData.product_quality) || Math.round(props.review) || 5
  editRatings.shipping = Number(props.reviewData.shipping) || Math.round(props.review) || 5
  isEditing.value = true
}

async function submitEdit() {
  if (!reviewId.value || isSavingEdit.value) return
  actionError.value = ''
  isSavingEdit.value = true
  try {
    await updateReview(reviewId.value, {
      value_for_money: editRatings.value_for_money,
      true_to_description: editRatings.true_to_description,
      product_quality: editRatings.product_quality,
      shipping: editRatings.shipping,
      comment: editComment.value.trim() || null
    })
    isEditing.value = false
    emit('updated')
  } catch (err: any) {
    actionError.value = extractReviewErrorMessage(err, 'Unable to update review.')
  } finally {
    isSavingEdit.value = false
  }
}

async function confirmDelete() {
  if (!reviewId.value || isDeleting.value) return
  actionError.value = ''
  isDeleting.value = true
  try {
    await deleteReview(reviewId.value)
    showDeleteConfirm.value = false
    emit('updated')
  } catch (err: any) {
    actionError.value = extractReviewErrorMessage(err, 'Unable to delete review.')
  } finally {
    isDeleting.value = false
  }
}

async function submitReply() {
  if (!reviewId.value || isSubmittingReply.value) return
  const trimmed = replyText.value.trim()
  if (!trimmed) {
    actionError.value = 'Enter a reply message.'
    return
  }
  actionError.value = ''
  isSubmittingReply.value = true
  try {
    await replyToReview(reviewId.value, trimmed)
    replyText.value = ''
    showReplyForm.value = false
    emit('updated')
  } catch (err: any) {
    actionError.value = extractReviewErrorMessage(err, 'Unable to post reply.')
  } finally {
    isSubmittingReply.value = false
  }
}

async function submitFlag() {
  if (!reviewId.value || isSubmittingFlag.value) return
  const trimmed = flagReason.value.trim()
  if (!trimmed) {
    actionError.value = 'Enter a reason for reporting this review.'
    return
  }
  actionError.value = ''
  isSubmittingFlag.value = true
  try {
    await flagReview(reviewId.value, trimmed)
    flagReason.value = ''
    showFlagForm.value = false
  } catch (err: any) {
    actionError.value = extractReviewErrorMessage(err, 'Unable to report review.')
  } finally {
    isSubmittingFlag.value = false
  }
}

async function handleVote(vote: 'up' | 'down') {
  if (!reviewId.value || isVoting.value || !isAuthenticated.value) return
  actionError.value = ''
  isVoting.value = true
  try {
    await voteHelpful(reviewId.value, vote)
    emit('updated')
  } catch (err: any) {
    actionError.value = extractReviewErrorMessage(err, 'Unable to record helpful vote.')
  } finally {
    isVoting.value = false
  }
}
</script>

<template>
  <article class="grid gap-3">
    <!-- Edit Review Form -->
    <form v-if="isEditing" class="space-y-4 rounded-ui border border-ui-border bg-surface-muted p-4" @submit.prevent="submitEdit">
      <div class="grid gap-3 sm:grid-cols-2">
        <div v-for="aspect in aspects" :key="aspect.key" class="flex items-center justify-between gap-2 rounded-ui-sm border border-ui-border bg-surface px-3 py-2">
          <span class="text-xs font-medium text-content">{{ aspect.label }}</span>
          <div class="flex items-center gap-1">
            <button
              v-for="n in 5"
              :key="n"
              type="button"
              :aria-label="`${aspect.label}: ${n} out of 5`"
              class="rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              @click="editRatings[aspect.key] = n"
            >
              <UiIcon
                name="star"
                size="xs"
                :class="n <= (editRatings[aspect.key] || 0) ? 'text-brand fill-current' : 'text-content-muted'"
              />
            </button>
          </div>
        </div>
      </div>

      <textarea
        v-model="editComment"
        rows="3"
        maxlength="2000"
        placeholder="Update your review comment"
        class="w-full rounded-ui border border-ui-border bg-surface px-3 py-2 text-sm text-content outline-none focus:border-brand focus-visible:ring-2 focus-visible:ring-brand/20"
      />

      <div class="flex flex-wrap justify-end gap-2">
        <UiButton type="button" variant="outline" size="sm" :disabled="isSavingEdit" @click="isEditing = false">
          Cancel
        </UiButton>
        <UiButton type="submit" variant="primary" size="sm" :loading="isSavingEdit" loading-text="Saving...">
          Save review
        </UiButton>
      </div>
    </form>

    <!-- Display Review -->
    <template v-else>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2" :aria-label="`Rated ${review} out of 5`">
          <ProductsReviewStars :review="review" />
        </div>
        <div v-if="isVerifiedPurchase" class="flex items-center gap-1.5 text-status-success">
          <UiIcon name="circle-check" size="xs" />
          <span class="text-xs font-medium">Verified purchase</span>
        </div>
      </div>

      <p class="text-sm leading-6 text-content">{{ text }}</p>

      <div class="flex flex-wrap items-center justify-between gap-3 text-xs text-content-muted">
        <p>{{ date }} by {{ reviewer }}</p>

        <div v-if="reviewId" class="flex flex-wrap items-center gap-3">
          <span>Helpful ({{ helpfulVotes }})</span>
          <template v-if="isAuthenticated">
            <button
              type="button"
              :disabled="isVoting"
              class="inline-flex items-center gap-1 font-medium text-content-muted hover:text-brand disabled:opacity-50"
              @click="handleVote('up')"
            >
              Helpful
            </button>
            <button
              type="button"
              :disabled="isVoting"
              class="inline-flex items-center gap-1 font-medium text-content-muted hover:text-content disabled:opacity-50"
              @click="handleVote('down')"
            >
              Not helpful
            </button>
          </template>
          <button
            v-if="canReply"
            type="button"
            class="inline-flex items-center gap-1 font-medium text-brand hover:underline"
            @click="showReplyForm = !showReplyForm; showFlagForm = false; actionError = ''"
          >
            Reply
          </button>
          <button
            v-if="canModify"
            type="button"
            class="inline-flex items-center gap-1 font-medium text-content hover:text-brand"
            @click="startEdit"
          >
            Edit
          </button>
          <button
            v-if="canModify"
            type="button"
            class="inline-flex items-center gap-1 font-medium text-status-danger hover:underline"
            @click="showDeleteConfirm = !showDeleteConfirm; actionError = ''"
          >
            Delete
          </button>
          <button
            v-if="canFlag"
            type="button"
            class="inline-flex items-center gap-1 font-medium text-content-muted hover:text-status-danger"
            @click="showFlagForm = !showFlagForm; showReplyForm = false; actionError = ''"
          >
            Report
          </button>
        </div>
      </div>
    </template>

    <p v-if="actionError" role="alert" class="text-xs text-status-danger">{{ actionError }}</p>

    <!-- Delete Confirmation -->
    <div v-if="showDeleteConfirm" class="flex flex-wrap items-center justify-between gap-3 rounded-ui border border-status-danger/30 bg-status-danger/10 p-3 text-xs text-status-danger">
      <span>Delete this review permanently?</span>
      <div class="flex gap-2">
        <UiButton type="button" variant="ghost" size="sm" :disabled="isDeleting" @click="showDeleteConfirm = false">
          Cancel
        </UiButton>
        <UiButton type="button" variant="danger" size="sm" :loading="isDeleting" loading-text="Deleting..." @click="confirmDelete">
          Confirm delete
        </UiButton>
      </div>
    </div>

    <!-- Reply Form -->
    <form v-if="showReplyForm" class="space-y-3 rounded-ui border border-ui-border bg-surface-muted p-3" @submit.prevent="submitReply">
      <textarea
        v-model="replyText"
        rows="2"
        maxlength="1000"
        placeholder="Write a reply..."
        class="w-full rounded-ui border border-ui-border bg-surface px-3 py-2 text-sm text-content outline-none focus:border-brand focus-visible:ring-2 focus-visible:ring-brand/20"
      />
      <div class="flex justify-end gap-2">
        <UiButton type="button" variant="outline" size="sm" :disabled="isSubmittingReply" @click="showReplyForm = false">
          Cancel
        </UiButton>
        <UiButton type="submit" variant="primary" size="sm" :loading="isSubmittingReply" loading-text="Posting...">
          Post reply
        </UiButton>
      </div>
    </form>

    <!-- Flag Form -->
    <form v-if="showFlagForm" class="space-y-3 rounded-ui border border-ui-border bg-surface-muted p-3" @submit.prevent="submitFlag">
      <textarea
        v-model="flagReason"
        rows="2"
        maxlength="500"
        placeholder="Why are you reporting this review?"
        class="w-full rounded-ui border border-ui-border bg-surface px-3 py-2 text-sm text-content outline-none focus:border-brand focus-visible:ring-2 focus-visible:ring-brand/20"
      />
      <div class="flex justify-end gap-2">
        <UiButton type="button" variant="outline" size="sm" :disabled="isSubmittingFlag" @click="showFlagForm = false">
          Cancel
        </UiButton>
        <UiButton type="submit" variant="danger" size="sm" :loading="isSubmittingFlag" loading-text="Submitting...">
          Submit report
        </UiButton>
      </div>
    </form>

    <!-- Existing Replies -->
    <div v-if="replies.length > 0" class="mt-1 space-y-2 border-l-2 border-ui-border pl-4">
      <div
        v-for="reply in replies"
        :key="reply.id"
        class="rounded-ui-sm bg-surface-muted px-3 py-2 text-xs"
      >
        <p class="font-medium text-content">
          {{ reply.user?.username || reply.user?.name || 'Seller' }}
        </p>
        <p class="mt-1 text-content-muted">{{ reply.comment }}</p>
      </div>
    </div>
  </article>
</template>
