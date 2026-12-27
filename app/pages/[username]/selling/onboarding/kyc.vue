<template>
  <LayoutsDashboard mode="buyer" page-title="Identity Verification">
    <div class="flex min-h-[calc(100vh-200px)] items-center justify-center p-4">
      <main :class="[
        'mx-auto w-full space-y-6 rounded-ui border border-ui-border bg-surface p-6 sm:p-8',
        kycStatus === 'approved' || kycStatus === 'pending' || isLoading ? 'max-w-lg' : 'max-w-2xl'
      ]">
        <!-- Status Icon -->
        <div v-if="!isLoading && kycStatus !== 'none'" class="text-center">
          <div
            :class="[
              'mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full',
              kycStatus === 'approved'
                ? 'bg-status-success/15 text-status-success'
                : kycStatus === 'rejected'
                  ? 'bg-status-danger/15 text-status-danger'
                  : 'bg-status-warning/15 text-status-warning'
            ]"
          >
            <UiIcon :name="statusIconName" size="xl" />
          </div>
          <UiBadge :severity="statusBadgeSeverity" size="large">
            {{ statusBadgeLabel }}
          </UiBadge>
        </div>

        <!-- Header -->
        <div class="text-center">
          <UiTypographyH2 class="text-2xl font-semibold text-content sm:text-3xl">KYC Verification</UiTypographyH2>
          <UiTypographyP class="mt-2 text-sm text-content-muted">
            <span v-if="isLoading">Loading your verification status…</span>
            <span v-else-if="kycStatus === 'approved'">Your identity verification has been approved.</span>
            <span v-else-if="kycStatus === 'pending'">Your verification documents are currently under review.</span>
            <span v-else-if="kycStatus === 'rejected'">Your previous KYC submission was rejected. Please review the reason below and resubmit your documents.</span>
            <span v-else>Upload your identification documents to increase customer trust and unlock higher selling limits.</span>
          </UiTypographyP>
        </div>

        <!-- Loading State -->
        <div v-if="isLoading" class="flex items-center justify-center py-10">
          <UiIcon name="loader" size="xl" class="animate-spin text-brand" />
        </div>

        <!-- Approved or Pending State -->
        <div v-else-if="kycStatus === 'approved' || kycStatus === 'pending'" class="space-y-6">
          <div
            :class="[
              'rounded-ui border p-4 text-sm',
              kycStatus === 'approved'
                ? 'border-status-success/30 bg-status-success/10 text-status-success'
                : 'border-status-warning/30 bg-status-warning/10 text-status-warning'
            ]"
          >
            <p v-if="kycStatus === 'approved'">
              Your store identity has been verified by our review team.
            </p>
            <p v-else>
              We have received your verification submission. We will notify you once review is complete.
            </p>
          </div>

          <div v-if="resolvedSellerId" class="space-y-3">
            <div v-if="documentError" class="rounded-ui border border-status-danger/30 bg-status-danger/10 p-3 text-sm text-status-danger" role="alert">
              {{ documentError }}
            </div>

            <UiButton
              type="button"
              variant="outline"
              class="w-full"
              :loading="isLoadingDocument"
              loading-text="Loading document..."
              @click="viewPrivateDocument"
            >
              View submitted document
            </UiButton>

            <div v-if="documentPreviewUrl" class="overflow-hidden rounded-ui border border-ui-border bg-surface-muted p-3">
              <div class="mb-2 flex items-center justify-between text-xs text-content-muted">
                <span>Private document preview</span>
                <button type="button" class="font-medium text-brand hover:underline" @click="clearDocumentPreview">
                  Close preview
                </button>
              </div>
              <img
                v-if="documentContentType.startsWith('image/')"
                :src="documentPreviewUrl"
                alt="Submitted KYC document"
                class="max-h-72 w-full rounded-ui object-contain bg-surface"
              >
              <a
                v-else
                :href="documentPreviewUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex text-sm font-medium text-brand hover:underline"
              >
                Open downloaded document
              </a>
            </div>
          </div>

          <FormButton type="button" class="w-full" @click="continueOnboarding">
            Continue Onboarding
          </FormButton>
        </div>

        <!-- KYC Form (none or rejected) -->
        <div v-else class="space-y-6">
          <div
            v-if="kycStatus === 'rejected'"
            class="rounded-ui border border-status-danger/30 bg-status-danger/10 p-4 text-sm text-status-danger"
            role="alert"
          >
            <p class="font-semibold">Verification rejected</p>
            <p v-if="kycRejectionReason" class="mt-1">Reason: {{ kycRejectionReason }}</p>
            <p v-else class="mt-1">Please upload clear, valid identification documents and try again.</p>
            <div v-if="resolvedSellerId" class="mt-3">
              <UiButton
                type="button"
                variant="outline"
                size="sm"
                :loading="isLoadingDocument"
                loading-text="Loading..."
                @click="viewPrivateDocument"
              >
                View previous submission
              </UiButton>
            </div>
          </div>

          <div v-else class="rounded-ui border border-ui-border bg-surface-muted p-4">
            <UiTypographyP class="text-sm text-content-muted">
              Please provide your identification documents for verification. Files are stored privately and accessed only by authorized reviewers.
            </UiTypographyP>
          </div>

          <div v-if="documentError" class="rounded-ui border border-status-danger/30 bg-status-danger/10 p-3 text-sm text-status-danger" role="alert">
            {{ documentError }}
          </div>

          <div v-if="documentPreviewUrl && kycStatus === 'rejected'" class="overflow-hidden rounded-ui border border-ui-border bg-surface-muted p-3">
            <div class="mb-2 flex items-center justify-between text-xs text-content-muted">
              <span>Previously submitted document</span>
              <button type="button" class="font-medium text-brand hover:underline" @click="clearDocumentPreview">
                Close preview
              </button>
            </div>
            <img
              v-if="documentContentType.startsWith('image/')"
              :src="documentPreviewUrl"
              alt="Previously submitted KYC document"
              class="max-h-72 w-full rounded-ui object-contain bg-surface"
            >
            <a
              v-else
              :href="documentPreviewUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex text-sm font-medium text-brand hover:underline"
            >
              Open downloaded document
            </a>
          </div>

          <form class="space-y-6" @submit.prevent="submitKyc">
            <FormSelect
              label="ID Type"
              v-model:selectedOption="form.id_type"
              :options="idTypeOptions"
              placeholder="Select the type of ID you're uploading"
              :error="errors.id_type"
              required
            />

            <FormInput
              label="ID Number (Optional)"
              type="text"
              v-model:inputValue="form.id_number"
              placeholder="Enter your ID number"
              :error="errors.id_number"
            />

            <div class="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <UiTypographyP class="mb-2 text-sm font-medium text-content">Front of ID</UiTypographyP>
                <ImageUpload
                  :previewUrl="frontPreviewSrc"
                  :disabled="isSubmitting"
                  :inputId="'frontPictureInput'"
                  @file-selected="handleFrontImageFile"
                  @remove="removeFrontImage"
                />
                <div v-if="errors.id_document_front" class="mt-1 text-sm text-status-danger">{{ errors.id_document_front }}</div>
              </div>

              <div>
                <UiTypographyP class="mb-2 text-sm font-medium text-content">Back of ID</UiTypographyP>
                <ImageUpload
                  :previewUrl="backPreviewSrc"
                  :disabled="isSubmitting"
                  :inputId="'backPictureInput'"
                  @file-selected="handleBackImageFile"
                  @remove="removeBackImage"
                />
                <div v-if="errors.id_document_back" class="mt-1 text-sm text-status-danger">{{ errors.id_document_back }}</div>
              </div>
            </div>

            <FormButton
              type="submit"
              :loading="isSubmitting"
              loading-text="Submitting..."
              class="w-full"
            >
              {{ kycStatus === 'rejected' ? 'Resubmit Verification' : 'Submit Verification' }}
            </FormButton>
          </form>
        </div>
      </main>
    </div>
  </LayoutsDashboard>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useCustomFetch } from '~/composables/useCustomFetch';
import { useAppToast } from '~/utils/toastify';
import { useOnboarding } from '~/composables/useOnboarding';
import { useOnboardingNavigation } from '@/composables/useOnboardingNavigation';
import { fetchPrivateSellerDocumentBlob, type KycStatus } from '~/utils/kyc';
import ImageUpload from '~/components/Form/ImageUpload.vue';

definePageMeta({
  middleware: ['auth'],
  requiresAuth: true,
  requiresVerification: true
});

useHead({
  title: 'Identity Verification | Kafinta',
  meta: [
    { name: 'description', content: 'Complete KYC verification to continue with seller onboarding' }
  ]
});

const toast = useAppToast();
const onboarding = useOnboarding();
const navigation = useOnboardingNavigation();

const isLoading = ref(true);
const isSubmitting = ref(false);
const localSubmittedStatus = ref<KycStatus | null>(null);
const submittedSellerId = ref<string | number | null>(null);

const isLoadingDocument = ref(false);
const documentError = ref('');
const documentPreviewUrl = ref('');
const documentContentType = ref('');

const frontPreviewSrc = ref('');
const backPreviewSrc = ref('');
const frontImageFile = ref<File | null>(null);
const backImageFile = ref<File | null>(null);
const errors = ref<Record<string, string>>({});

const form = ref({
  id_type: '',
  id_number: ''
});

const idTypeOptions = [
  { label: 'National I.D Card', value: 'National I.D Card' },
  { label: 'National Identity Number (N.I.N)', value: 'National Identity Number (N.I.N)' },
  { label: 'International Passport', value: 'International Passport' },
  { label: "Driver's License", value: "Driver's License" }
];

const kycStatus = computed<KycStatus>(() => localSubmittedStatus.value || onboarding.kycStatus.value);
const kycRejectionReason = computed(() => onboarding.kycRejectionReason.value);
const resolvedSellerId = computed(() => onboarding.sellerId.value ?? submittedSellerId.value);

const statusIconName = computed(() => {
  switch (kycStatus.value) {
    case 'approved':
      return 'circle-check';
    case 'rejected':
      return 'triangle-alert';
    default:
      return 'clock';
  }
});

const statusBadgeSeverity = computed<'success' | 'danger' | 'warning' | 'secondary'>(() => {
  switch (kycStatus.value) {
    case 'approved':
      return 'success';
    case 'rejected':
      return 'danger';
    case 'pending':
      return 'warning';
    default:
      return 'secondary';
  }
});

const statusBadgeLabel = computed(() => {
  switch (kycStatus.value) {
    case 'approved':
      return 'Approved';
    case 'rejected':
      return 'Rejected';
    case 'pending':
      return 'Under Review';
    default:
      return 'Not Submitted';
  }
});

function clearDocumentPreview() {
  if (documentPreviewUrl.value && import.meta.client) {
    URL.revokeObjectURL(documentPreviewUrl.value);
  }
  documentPreviewUrl.value = '';
  documentContentType.value = '';
}

async function viewPrivateDocument() {
  const targetSellerId = resolvedSellerId.value;
  if (!targetSellerId || isLoadingDocument.value) return;

  isLoadingDocument.value = true;
  documentError.value = '';
  clearDocumentPreview();

  try {
    const { blob, contentType } = await fetchPrivateSellerDocumentBlob(targetSellerId);
    const objectUrl = URL.createObjectURL(blob);
    documentContentType.value = contentType;
    if (contentType.startsWith('image/')) {
      documentPreviewUrl.value = objectUrl;
    } else {
      documentPreviewUrl.value = objectUrl;
      window.open(objectUrl, '_blank', 'noopener,noreferrer');
    }
  } catch (err: any) {
    documentError.value = err?.message || 'Unable to load submitted verification document.';
  } finally {
    isLoadingDocument.value = false;
  }
}

async function continueOnboarding() {
  await navigation.continueOnboarding();
}

function handleFrontImageFile(file: File | null) {
  frontImageFile.value = file;
  if (file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      frontPreviewSrc.value = String(e.target?.result || '');
    };
    reader.readAsDataURL(file);
  } else {
    frontPreviewSrc.value = '';
  }
}

function handleBackImageFile(file: File | null) {
  backImageFile.value = file;
  if (file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      backPreviewSrc.value = String(e.target?.result || '');
    };
    reader.readAsDataURL(file);
  } else {
    backPreviewSrc.value = '';
  }
}

function removeFrontImage() {
  frontImageFile.value = null;
  frontPreviewSrc.value = '';
}

function removeBackImage() {
  backImageFile.value = null;
  backPreviewSrc.value = '';
}

const validateForm = () => {
  errors.value = {};
  let isValid = true;

  if (!form.value.id_type) {
    errors.value.id_type = 'Please select an ID type';
    isValid = false;
  }

  if (!frontImageFile.value) {
    errors.value.id_document_front = 'Front image is required';
    isValid = false;
  }

  if (!backImageFile.value) {
    errors.value.id_document_back = 'Back image is required';
    isValid = false;
  }

  return isValid;
};

const submitKyc = async () => {
  if (!validateForm()) {
    toast.error('Error', 'Please fill in all required fields');
    return;
  }

  isSubmitting.value = true;
  clearDocumentPreview();
  documentError.value = '';

  try {
    const formData = new FormData();
    formData.append('id_type', form.value.id_type);
    if (form.value.id_number) {
      formData.append('id_number', form.value.id_number);
    }
    if (frontImageFile.value) {
      formData.append('id_document[]', frontImageFile.value);
    }
    if (backImageFile.value) {
      formData.append('id_document[]', backImageFile.value);
    }

    const response: any = await useCustomFetch('/api/seller/verify-kyc', {
      method: 'POST',
      body: formData
    });

    if (response?.status === 'success') {
      submittedSellerId.value = response?.data?.seller?.id ?? response?.data?.seller_id ?? submittedSellerId.value;
      localSubmittedStatus.value = 'pending';
      await onboarding.fetchProgress(true);
      toast.success('Success', response.message || 'KYC verification submitted for review');
    } else {
      toast.error('Error', response?.message || 'Failed to submit KYC verification');
    }
  } catch (err: any) {
    toast.error('Error', err?.data?.message || err?.message || 'An unexpected error occurred');
  } finally {
    isSubmitting.value = false;
  }
};

onMounted(async () => {
  try {
    await onboarding.fetchProgress(true);
  } catch (err) {
    console.error('Failed to check KYC status:', err);
  } finally {
    isLoading.value = false;
  }
});

onBeforeUnmount(clearDocumentPreview);
</script>
