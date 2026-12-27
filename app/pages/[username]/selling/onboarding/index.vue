<template>
  <LayoutsDashboard mode="buyer" page-title="Seller Onboarding">
    <div class="flex flex-wrap items-center justify-between gap-4 rounded-ui border border-ui-border bg-surface p-5">
      <div>
        <UiTypographyH3>Seller Onboarding</UiTypographyH3>
        <UiTypographyP class="mt-1 text-content-muted">Complete all required steps to start selling on our platform.</UiTypographyP>
      </div>

      <!-- Progress Summary -->
      <UiTypographyH2 color="primary" class="font-bold">
        {{ completionSummary.required_completed }}/{{ completionSummary.required_total }}
      </UiTypographyH2>
    </div>

    <!-- Required Steps -->
    <div class="mt-8">
      <UiTypographyH3 class="mb-4">Required Steps</UiTypographyH3>
      <ul class="grid gap-6 lg:grid-cols-2">
        <!-- Loading skeletons -->
        <template v-if="isLoading">
          <UiSkeleton v-for="i in 4" :key="i" height="12rem" />
        </template>

        <!-- Dynamic required step cards -->
        <template v-else>
          <li
            v-for="step in requiredSteps"
            :key="step.id"
            class="rounded-ui border border-ui-border bg-surface p-5"
          >
            <div class="mb-3 flex items-center justify-between gap-3">
              <UiTypographyH3>{{ step.name }}</UiTypographyH3>
              <div class="flex items-center gap-2">
                <UiIcon v-if="step.completed" name="circle-check" size="md" class="text-status-success" />
                <span v-else class="h-5 w-5 rounded-full border border-ui-border-strong bg-surface-muted"></span>
              </div>
            </div>

            <!-- Benefit description -->
            <UiTypographyP class="mb-2 text-sm text-content-muted">{{ step.benefit }}</UiTypographyP>

            <!-- Estimated time -->
            <UiTypographyP class="mb-4 text-xs text-content-muted">
              <span class="inline-flex items-center gap-1">
                <UiIcon name="clock" size="xs" />
                {{ step.estimated_time }}
              </span>
            </UiTypographyP>

            <ClientOnly>
              <UiButton
                v-if="step.completed"
                variant="primary"
                disabled
              >
                {{ getCompletedButtonText(step.id) }}
              </UiButton>
              <UiButton
                v-else
                variant="primary"
                :to="getStepUrl(step.id)"
              >
                {{ getActionButtonText(step.id) }}
              </UiButton>
            </ClientOnly>
          </li>
        </template>
      </ul>
    </div>

    <!-- Optional Steps Enhancement (shown after required steps are complete) -->
    <div v-if="!isLoading && canComplete" class="mt-8 rounded-ui-lg border border-status-success/30 bg-status-success/10 p-6">
      <div class="mb-6 text-center">
        <div class="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-status-success/15 text-status-success">
          <UiIcon name="circle-check" size="lg" />
        </div>
        <UiTypographyH3 class="mb-2 text-status-success">Ready to start selling!</UiTypographyH3>
        <UiTypographyP class="text-sm text-content-muted">You can also complete these optional steps to enhance your seller profile:</UiTypographyP>
      </div>

      <div class="mb-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <!-- Dynamic optional step cards -->
        <div
          v-for="step in optionalSteps"
          :key="step.id"
          class="rounded-ui border border-ui-border bg-surface p-4"
        >
          <div class="mb-2 flex items-center justify-between gap-2">
            <UiTypographyH3 class="text-content">{{ step.name }}</UiTypographyH3>
            <UiBadge
              v-if="step.id === 'kyc_verification'"
              :severity="getKycBadgeSeverity(step)"
              size="small"
            >
              {{ getKycBadgeLabel(step) }}
            </UiBadge>
            <UiIcon v-else-if="step.completed" name="circle-check" size="md" class="text-status-success" />
            <span v-else class="h-5 w-5 rounded-full border border-ui-border-strong bg-surface-muted"></span>
          </div>

          <!-- Benefit description -->
          <UiTypographyP class="mb-2 h-[3lh] text-sm text-content-muted">{{ step.benefit }}</UiTypographyP>

          <!-- Rejection reason for rejected KYC -->
          <p
            v-if="step.id === 'kyc_verification' && getKycStepStatus(step) === 'rejected' && (step.rejection_reason || kycRejectionReason)"
            class="mb-3 rounded-ui-sm border border-status-danger/30 bg-status-danger/10 p-2 text-xs text-status-danger"
          >
            Rejected: {{ step.rejection_reason || kycRejectionReason }}
          </p>

          <!-- Estimated time -->
          <UiTypographyP class="mb-3 text-xs text-content-muted">
            <span class="inline-flex items-center gap-1">
              <UiIcon name="clock" size="xs" class="text-content-muted" />
              {{ step.estimated_time }}
            </span>
          </UiTypographyP>

          <UiButton
            v-if="step.id === 'kyc_verification' && getKycStepStatus(step) === 'approved'"
            variant="primary"
            size="sm"
            class="w-full"
            disabled
          >
            Verified
          </UiButton>
          <UiButton
            v-else-if="step.id === 'kyc_verification'"
            :variant="getKycStepStatus(step) === 'pending' ? 'outline' : 'primary'"
            size="sm"
            class="w-full"
            :to="getOptionalStepUrl(step.id)"
          >
            {{ getKycActionLabel(step) }}
          </UiButton>
          <UiButton
            v-else-if="!step.completed"
            variant="primary"
            size="sm"
            class="w-full"
            :to="getOptionalStepUrl(step.id)"
          >
            {{ getOptionalActionButtonText(step.id) }}
          </UiButton>
          <UiButton v-else variant="primary" size="sm" class="w-full" disabled>
            {{ getOptionalCompletedButtonText(step.id) }}
          </UiButton>
        </div>
      </div>

      <!-- Complete Onboarding Button -->
      <div class="text-center">
        <UiButton variant="primary" :loading="isCompletingOnboarding" loading-text="Completing..." class="mx-auto w-full max-w-md" @click="completeOnboarding">
          Complete Onboarding &amp; Start Selling
        </UiButton>
      </div>
    </div>

    <!-- Missing Requirements -->
    <div v-else-if="!isLoading && missingRequiredSteps.length > 0" class="mt-8 rounded-ui border border-ui-border bg-surface p-5">
      <UiTypographyH3>Complete These Required Steps:</UiTypographyH3>
      <ul class="mt-2 list-disc space-y-1 pl-5 text-sm text-content-muted">
        <li v-for="requirement in missingRequiredSteps" :key="requirement">
          {{ formatRequirement(requirement) }}
        </li>
      </ul>
    </div>
  </LayoutsDashboard>
</template>
<script setup>
definePageMeta({
  middleware: ['auth'],
  requiresAuth: true,
  isOnboardingRoute: true
  // Note: We don't require seller role for onboarding since this is where users become sellers
  // Note: We don't require verification since email verification is part of onboarding
});

useHead({
  title: 'Seller Onboarding | Kafinta',
  meta: [
    { name: 'description', content: 'Complete your seller onboarding to start selling on Kafinta' }
  ]
});

import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useOnboarding } from "@/composables/useOnboarding.ts";
import { useOnboardingNavigation } from "@/composables/useOnboardingNavigation.ts";
import { useAuthStore } from '~/stores/auth';
import { useCustomFetch } from '~/composables/useCustomFetch';
import { useAppToast } from '~/utils/toastify';

const router = useRouter();
const auth = useAuthStore();
const onboarding = useOnboarding();
const navigation = useOnboardingNavigation();
const toast = useAppToast();

// Local state
const isLoading = ref(false);
const isCompletingOnboarding = ref(false);

// Computed properties from onboarding composable
const canComplete = computed(() => onboarding.canComplete.value);
const completionSummary = computed(() => onboarding.completionSummary.value);
const missingRequiredSteps = computed(() => onboarding.missingRequiredSteps.value);
const requiredSteps = computed(() => onboarding.requiredSteps.value);
const optionalSteps = computed(() => onboarding.optionalSteps.value);
const kycRejectionReason = computed(() => onboarding.kycRejectionReason.value);

// Initialize auth and fetch progress
onMounted(async () => {
  // If user is already a seller, they've completed onboarding
  if (auth.isSeller) {
    // Redirect to seller dashboard
    await navigation.goToDashboard();
  } else {
    // Fetch seller progress from the API
    isLoading.value = true;
    try {
      await onboarding.fetchProgress(true);
    } catch (error) {
      // Silently fail - fallback data will be used
      // This can happen if the backend doesn't allow non-sellers to access the endpoint
      console.warn('Failed to fetch seller progress, using fallback data:', error);
    } finally {
      isLoading.value = false;
    }
  }
});

// Format requirement text for display
function formatRequirement(requirement) {
  // Convert snake_case to readable text
  const formatted = requirement
    .replace(/_/g, ' ')
    .replace(/\b\w/g, l => l.toUpperCase());

  return formatted;
}

// Helper methods for step URLs and button text
function getStepUrl(stepId) {
  const routeMap = {
    'email_verification': { name: 'username-selling-onboarding-email', params: { username: router.currentRoute.value.params.username } },
    'phone_verification': { name: 'username-selling-onboarding-phone', params: { username: router.currentRoute.value.params.username } },
    'profile_completion': { name: 'username-selling-onboarding-profile', params: { username: router.currentRoute.value.params.username } },
    'agreement_acceptance': { name: 'username-selling-onboarding-agreement', params: { username: router.currentRoute.value.params.username } }
  };

  return routeMap[stepId] || { name: 'username-selling-onboarding', params: { username: router.currentRoute.value.params.username } };
}

function getActionButtonText(stepId) {
  const textMap = {
    'email_verification': 'Verify Email',
    'phone_verification': 'Verify Phone',
    'profile_completion': 'Complete Profile',
    'agreement_acceptance': 'Review Agreement'
  };

  return textMap[stepId] || 'Continue';
}

function getCompletedButtonText(stepId) {
  const textMap = {
    'email_verification': 'Verified',
    'phone_verification': 'Verified',
    'profile_completion': 'Completed',
    'agreement_acceptance': 'Accepted'
  };

  return textMap[stepId] || 'Completed';
}

function getOptionalStepUrl(stepId) {
  const routeMap = {
    'kyc_verification': { name: 'username-selling-onboarding-kyc', params: { username: router.currentRoute.value.params.username } },
    'payment_information': { name: 'username-selling-onboarding-payment', params: { username: router.currentRoute.value.params.username } },
    'social_media': { name: 'username-selling-onboarding-social', params: { username: router.currentRoute.value.params.username } }
  };

  return routeMap[stepId] || { name: 'username-selling-onboarding', params: { username: router.currentRoute.value.params.username } };
}

function getOptionalActionButtonText(stepId) {
  const textMap = {
    'kyc_verification': 'Verify Identity',
    'payment_information': 'Set Up Payment',
    'social_media': 'Add Social Media'
  };

  return textMap[stepId] || 'Complete';
}

function getOptionalCompletedButtonText(stepId) {
  const textMap = {
    'kyc_verification': 'Verified',
    'payment_information': 'Completed',
    'social_media': 'Completed'
  };

  return textMap[stepId] || 'Completed';
}

function getKycStepStatus(step) {
  if (step?.status === 'pending' || step?.status === 'approved' || step?.status === 'rejected' || step?.status === 'none') {
    return step.status;
  }
  return step?.completed ? 'approved' : onboarding.kycStatus.value;
}

function getKycBadgeSeverity(step) {
  switch (getKycStepStatus(step)) {
    case 'approved':
      return 'success';
    case 'rejected':
      return 'danger';
    case 'pending':
      return 'warning';
    default:
      return 'secondary';
  }
}

function getKycBadgeLabel(step) {
  switch (getKycStepStatus(step)) {
    case 'approved':
      return 'Approved';
    case 'rejected':
      return 'Rejected';
    case 'pending':
      return 'Under Review';
    default:
      return 'Optional';
  }
}

function getKycActionLabel(step) {
  switch (getKycStepStatus(step)) {
    case 'pending':
      return 'View Status';
    case 'rejected':
      return 'Resubmit KYC';
    default:
      return 'Verify Identity';
  }
}



// Complete onboarding and redirect to dashboard (page handles its own API call)
async function completeOnboarding() {
  isCompletingOnboarding.value = true;

  try {
    const response = await useCustomFetch('/api/seller/complete-onboarding', {
      method: 'POST'
    });

    if (response.status === 'success') {
      toast.success('Success', response.message || 'Onboarding completed successfully');

      // Update auth store with new user data (including seller role)
      if (response.data?.user) {
        auth.setUser(response.data.user);
      }
      // Set roles if included in response
      if (response.data?.roles) {
        auth.setRoles(response.data.roles);
      } else if (response.data?.user?.roles) {
        auth.setRoles(response.data.user.roles);
      }

      // Fetch fresh profile from backend to ensure seller role is persisted
      // This ensures the middleware will recognize the user as a seller
      const profileResponse = await useCustomFetch('/api/user/profile', {
        method: 'GET'
      });

      if (profileResponse.status === 'success' && profileResponse.data?.user) {
        auth.setUser(profileResponse.data.user);
        if (profileResponse.data?.roles) {
          auth.setRoles(profileResponse.data.roles);
        } else if (profileResponse.data?.user?.roles) {
          auth.setRoles(profileResponse.data.user.roles);
        }
      }

      // Redirect to seller dashboard automatically
      await navigation.goToDashboard();
    } else {
      toast.error('Error', response.message || 'Failed to complete onboarding');
    }
  } catch (error) {
    console.error('Failed to complete onboarding:', error);
    toast.error('Error', 'An unexpected error occurred');
  } finally {
    isCompletingOnboarding.value = false;
  }
}
</script>
