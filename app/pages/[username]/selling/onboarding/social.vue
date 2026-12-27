<template>
  <LayoutsDashboard mode="seller" page-title="Social Media Setup">
    <div class="flex min-h-[calc(100vh-200px)] items-center justify-center p-4">
      <main :class="[
        'mx-auto w-full space-y-6 rounded-ui-lg border border-ui-border bg-surface p-8',
        socialMediaCompleted || isLoading ? 'max-w-md' : 'max-w-2xl'
      ]">
        <!-- Success Icon (when social media completed) -->
        <div v-if="socialMediaCompleted" class="text-center">
          <div class="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-status-success/15">
            <UiIcon name="circle-check" size="xl" class="text-status-success" />
          </div>
        </div>

        <!-- Header -->
        <div class="text-center">
          <UiTypographyH2 class="text-3xl font-medium">Business Social Media</UiTypographyH2>
          <UiTypographyP class="mt-2 text-sm text-content-muted">
            <span v-if="isLoading">Loading your social media information...</span>
            <span v-else-if="socialMediaCompleted">Your social media information has been successfully saved.</span>
            <span v-else>Add your social media accounts to help customers connect with your brand.</span>
          </UiTypographyP>
        </div>

        <!-- Loading State -->
        <div v-if="isLoading" class="flex items-center justify-center py-10">
          <UiIcon name="loader" size="xl" class="animate-spin text-brand" />
        </div>

        <!-- Success/Already Completed State -->
        <div v-else-if="socialMediaCompleted" class="space-y-6 text-center">
          <FormButton type="button" @click="continueOnboarding" class="w-full">Continue Onboarding</FormButton>
        </div>

        <!-- Social Media Form -->
        <div v-else class="space-y-6">
          <div class="rounded-ui border border-ui-border bg-surface-muted p-4">
            <UiTypographyP class="text-sm text-content-muted">Add your social media accounts to showcase your business and build customer trust. All fields are optional.</UiTypographyP>
          </div>

        <form @submit.prevent="submitSocialMedia" class="mt-6">
          <div class="grid grid-cols-1 gap-6 md:grid-cols-2">
            <!-- Instagram -->
            <div class="space-y-2">
              <label class="mb-2 block text-sm font-medium text-content">Instagram Handle</label>
              <FormInputGroup :error="!!errors.instagram_handle">
                <FormInputGroupAddon>
                  <img src="/images/logos/instagram-color.svg" class="h-5 w-5" alt="Instagram" />
                </FormInputGroupAddon>
                <FormInputText
                  v-model="form.instagram_handle"
                  placeholder="@nike"
                  type="text"
                  aria-describedby="instagram-help"
                />
              </FormInputGroup>
              <div v-if="errors.instagram_handle" class="text-sm text-status-danger">{{ errors.instagram_handle }}</div>
            </div>

            <!-- Facebook -->
            <div class="space-y-2">
              <label class="mb-2 block text-sm font-medium text-content">Facebook Page</label>
              <FormInputGroup :error="!!errors.facebook_page">
                <FormInputGroupAddon>
                  <img src="/images/logos/facebook-color.svg" class="h-5 w-5" alt="Facebook" />
                </FormInputGroupAddon>
                <FormInputText
                  v-model="form.facebook_page"
                  placeholder="facebook.com/nike"
                  type="text"
                  aria-describedby="facebook-help"
                />
              </FormInputGroup>
              <div v-if="errors.facebook_page" class="text-sm text-status-danger">{{ errors.facebook_page }}</div>
            </div>

            <!-- X -->
            <div class="space-y-2">
              <label class="mb-2 block text-sm font-medium text-content">X Handle</label>
              <FormInputGroup :error="!!errors.twitter_handle">
                <FormInputGroupAddon>
                  <img src="/images/logos/x.svg" class="h-5 w-5" alt="X (Twitter)" />
                </FormInputGroupAddon>
                <FormInputText
                  v-model="form.twitter_handle"
                  placeholder="@nike"
                  type="text"
                  aria-describedby="twitter-help"
                />
              </FormInputGroup>
              <div v-if="errors.twitter_handle" class="text-sm text-status-danger">{{ errors.twitter_handle }}</div>
            </div>

            <!-- LinkedIn -->
            <div class="space-y-2">
              <label class="mb-2 block text-sm font-medium text-content">LinkedIn Page</label>
              <FormInputGroup :error="!!errors.linkedin_page">
                <FormInputGroupAddon>
                  <img src="/images/logos/linkedin.svg" class="h-5 w-5" alt="LinkedIn" />
                </FormInputGroupAddon>
                <FormInputText
                  v-model="form.linkedin_page"
                  placeholder="linkedin.com/company/nike"
                  type="text"
                  aria-describedby="linkedin-help"
                />
              </FormInputGroup>
              <div v-if="errors.linkedin_page" class="text-sm text-status-danger">{{ errors.linkedin_page }}</div>
            </div>

            <!-- TikTok -->
            <div class="space-y-2">
              <label class="mb-2 block text-sm font-medium text-content">TikTok Handle</label>
              <FormInputGroup :error="!!errors.tiktok_handle">
                <FormInputGroupAddon>
                  <img src="/images/logos/tiktok.svg" class="h-5 w-5" alt="TikTok" />
                </FormInputGroupAddon>
                <FormInputText
                  v-model="form.tiktok_handle"
                  placeholder="@nike"
                  type="text"
                  aria-describedby="tiktok-help"
                />
              </FormInputGroup>
              <div v-if="errors.tiktok_handle" class="text-sm text-status-danger">{{ errors.tiktok_handle }}</div>
            </div>

            <!-- YouTube -->
            <div class="space-y-2">
              <label class="mb-2 block text-sm font-medium text-content">YouTube Channel</label>
              <FormInputGroup :error="!!errors.youtube_channel">
                <FormInputGroupAddon>
                  <img src="/images/logos/youtube.svg" class="h-5 w-5" alt="YouTube" />
                </FormInputGroupAddon>
                <FormInputText
                  v-model="form.youtube_channel"
                  placeholder="youtube.com/@nike"
                  type="text"
                  aria-describedby="youtube-help"
                />
              </FormInputGroup>
              <div v-if="errors.youtube_channel" class="text-sm text-status-danger">{{ errors.youtube_channel }}</div>
            </div>
          </div>

          <div class="mt-8">
            <FormButton
              type="submit"
              :loading="isSubmitting"
              loading-text="Saving..."
              class="w-full"
            >
              Save Social Media
            </FormButton>
          </div>
        </form>
        </div>
      </main>
    </div>
  </LayoutsDashboard>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useCustomFetch } from '~/composables/useCustomFetch';
import { useAppToast } from '~/utils/toastify';
import { useOnboardingNavigation } from '@/composables/useOnboardingNavigation';

definePageMeta({
  middleware: ['auth'],
  requiresAuth: true,
  requiresVerification: true
});

useHead({
  title: 'Social Media Setup | Kafinta',
  meta: [
    { name: 'description', content: 'Add your social media accounts to showcase your business' }
  ]
});

const router = useRouter();
const route = useRoute();
const toast = useAppToast();
const navigation = useOnboardingNavigation();
const continueOnboarding = () => navigation.continueOnboarding();

// State variables
const isLoading = ref(true);
const isSubmitting = ref(false);
const socialMediaCompleted = ref(false);
const errors = ref({});

// Form data
const form = ref({
  instagram_handle: '',
  facebook_page: '',
  twitter_handle: '',
  linkedin_page: '',
  tiktok_handle: '',
  youtube_channel: ''
});

// Check if social media is already completed
onMounted(async () => {
  try {
    const response = await useCustomFetch('/api/seller/progress', {
      method: 'GET'
    });

    if (response.status === 'success' && response.data?.completed_steps?.includes('social_media')) {
      socialMediaCompleted.value = true;
    }
  } catch (error) {
    console.error('Failed to check social media status:', error);
  } finally {
    isLoading.value = false;
  }
});

// Validate form
const validateForm = () => {
  errors.value = {};
  let isValid = true;

  // Validate URLs if provided
  const urlFields = {
    facebook_page: 'facebook.com',
    linkedin_page: 'linkedin.com',
    youtube_channel: 'youtube.com'
  };

  Object.entries(urlFields).forEach(([field, domain]) => {
    if (form.value[field]) {
      const url = form.value[field];

      // Check if it contains the correct domain
      if (!url.includes(domain)) {
        errors.value[field] = `Please enter a valid ${domain} URL`;
        isValid = false;
      } else if (!url.startsWith('http')) {
        // Add https:// if not present
        form.value[field] = 'https://' + url;
      }
    }
  });

  // Validate handles if provided (should start with @)
  const handleFields = ['instagram_handle', 'twitter_handle', 'tiktok_handle'];
  handleFields.forEach(field => {
    if (form.value[field] && !form.value[field].startsWith('@')) {
      form.value[field] = '@' + form.value[field];
    }
  });

  return isValid;
};

// Submit social media
const submitSocialMedia = async () => {
  if (!validateForm()) {
    toast.error('Error', 'Please check your social media links');
    return;
  }

  isSubmitting.value = true;

  try {
    const response = await useCustomFetch('/api/seller/update-social-media', {
      method: 'POST',
      body: form.value
    });

    if (response.status === 'success') {
      socialMediaCompleted.value = true;
      toast.success('Success', response.message || 'Social media information saved successfully');

      // Redirect to onboarding page after a brief delay
      setTimeout(() => {
        navigation.continueOnboarding();
      }, 1500);
    } else {
      toast.error('Error', response.message || 'Failed to save social media information');
    }
  } catch (error) {
    toast.error('Error', 'An unexpected error occurred');
  } finally {
    isSubmitting.value = false;
  }
};
</script>
