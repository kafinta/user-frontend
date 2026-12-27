<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { useAuthStore } from '~/stores/auth'
import { useAuthApi } from '~/composables/useAuthApi'
import { useAppToast } from '~/utils/toastify'
import {
  extractAccountApiError,
  isValidEmailAddress,
  validateProfilePictureFile
} from '~/utils/account'

definePageMeta({
  middleware: ['auth'],
  requiresAuth: true,
  requiresVerification: true
})

useHead({
  title: 'Account Settings | Kafinta',
  meta: [
    { name: 'description', content: 'Manage your Kafinta account settings' }
  ]
})

const toast = useAppToast()
const authStore = useAuthStore()
const { fetchProfile, updateProfile, uploadProfilePicture, updateEmail } = useAuthApi()
const {
  preferences,
  isPreferencesLoading,
  isSavingPreferences,
  preferencesError,
  fetchPreferences,
  updatePreferences
} = useNotifications()

// Account Profile State
const isLoadingProfile = ref(true)
const profileLoadError = ref('')
const profileForm = reactive({
  username: authStore.user?.username || '',
  phone_number: (authStore.user as any)?.phone_number || ''
})
const profileErrors = ref<Record<string, string>>({})
const profileStatusMessage = ref('')
const profileErrorMessage = ref('')
const isSavingProfile = ref(false)

// Avatar State
const selectedAvatarFile = ref<File | null>(null)
const avatarPreviewUrl = ref('')
const avatarError = ref('')
const avatarSuccess = ref('')
const isUploadingAvatar = ref(false)

// Email Update State
const newEmail = ref('')
const emailError = ref('')
const emailSuccess = ref('')
const isUpdatingEmail = ref(false)

// Notification Preferences State
const notificationPreferences = ref<Record<string, { email_enabled: boolean; app_enabled: boolean }>>({})
const preferencesSaved = ref(false)
const notificationTypes = computed(() =>
  Object.entries(notificationPreferences.value).map(([key]) => ({
    key,
    label: key
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ')
  }))
)

const currentEmail = computed(() => authStore.user?.email || 'Not set')
const isEmailVerified = computed(() => authStore.isVerified || Boolean(authStore.user?.email_verified_at))
const activeUsername = computed(() => authStore.user?.username || 'user')

function clearAvatarPreview() {
  if (avatarPreviewUrl.value && import.meta.client) {
    URL.revokeObjectURL(avatarPreviewUrl.value)
  }
  avatarPreviewUrl.value = ''
}

function syncProfileFormFromStore() {
  profileForm.username = authStore.user?.username || ''
  profileForm.phone_number = (authStore.user as any)?.phone_number || ''
}

async function loadAccountProfile() {
  isLoadingProfile.value = true
  profileLoadError.value = ''
  try {
    await fetchProfile()
    syncProfileFormFromStore()
  } catch (err: any) {
    profileLoadError.value = err?.data?.message || err?.message || 'Unable to load account details.'
    syncProfileFormFromStore()
  } finally {
    isLoadingProfile.value = false
  }
}

function onAvatarFileSelected(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0] || null
  avatarError.value = ''
  avatarSuccess.value = ''
  clearAvatarPreview()

  if (!file) {
    selectedAvatarFile.value = null
    return
  }

  const validationError = validateProfilePictureFile(file)
  if (validationError) {
    selectedAvatarFile.value = null
    avatarError.value = validationError
    input.value = ''
    return
  }

  selectedAvatarFile.value = file
  if (import.meta.client) {
    avatarPreviewUrl.value = URL.createObjectURL(file)
  }
}

async function submitAvatarUpload() {
  avatarError.value = ''
  avatarSuccess.value = ''

  const validationError = validateProfilePictureFile(selectedAvatarFile.value)
  if (validationError || !selectedAvatarFile.value) {
    avatarError.value = validationError || 'Please select an image file.'
    return
  }

  isUploadingAvatar.value = true
  try {
    const response = await uploadProfilePicture(selectedAvatarFile.value)
    await fetchProfile().catch(() => {})
    clearAvatarPreview()
    selectedAvatarFile.value = null
    avatarSuccess.value = response?.message || 'Profile picture updated.'
    toast.success('Profile picture updated')
  } catch (err: any) {
    const parsed = extractAccountApiError(err, 'Unable to upload profile picture.')
    avatarError.value = parsed.message
  } finally {
    isUploadingAvatar.value = false
  }
}

async function submitProfileDetails() {
  profileErrors.value = {}
  profileStatusMessage.value = ''
  profileErrorMessage.value = ''

  const trimmedUsername = profileForm.username.trim()
  if (!trimmedUsername) {
    profileErrors.value.username = 'Username is required.'
    return
  }

  isSavingProfile.value = true
  const previousUsername = authStore.user?.username
  try {
    const response = await updateProfile({
      username: trimmedUsername,
      phone_number: profileForm.phone_number.trim()
    })
    syncProfileFormFromStore()
    profileStatusMessage.value = response?.message || 'Profile details saved.'
    toast.success('Profile updated')

    const updatedUsername = authStore.user?.username || trimmedUsername
    if (updatedUsername && updatedUsername !== previousUsername) {
      await navigateTo({
        name: 'username-settings',
        params: { username: updatedUsername }
      }, { replace: true })
    }
  } catch (err: any) {
    const parsed = extractAccountApiError(err, 'Unable to update profile details.')
    profileErrors.value = parsed.fieldErrors
    profileErrorMessage.value = parsed.message
  } finally {
    isSavingProfile.value = false
  }
}

async function submitEmailUpdate() {
  emailError.value = ''
  emailSuccess.value = ''

  const trimmedEmail = newEmail.value.trim()
  if (!trimmedEmail) {
    emailError.value = 'Enter a new email address.'
    return
  }
  if (!isValidEmailAddress(trimmedEmail)) {
    emailError.value = 'Enter a valid email address.'
    return
  }
  if (trimmedEmail.toLowerCase() === currentEmail.value.toLowerCase()) {
    emailError.value = 'New email matches your current email address.'
    return
  }

  isUpdatingEmail.value = true
  try {
    const response = await updateEmail(trimmedEmail)
    newEmail.value = ''
    emailSuccess.value = response?.message || 'Email updated. Please check your inbox to verify your new email address.'
    toast.success('Email updated')
  } catch (err: any) {
    const parsed = extractAccountApiError(err, 'Unable to update email address.')
    emailError.value = parsed.fieldErrors.email || parsed.message
  } finally {
    isUpdatingEmail.value = false
  }
}

async function loadPreferences() {
  if (await fetchPreferences()) {
    notificationPreferences.value = JSON.parse(JSON.stringify(preferences.value))
  }
}

async function savePreferences() {
  preferencesSaved.value = await updatePreferences(notificationPreferences.value)
}

onMounted(() => {
  loadAccountProfile()
  loadPreferences()
})

onBeforeUnmount(clearAvatarPreview)
</script>

<template>
  <LayoutsDashboard mode="buyer" page-title="Account Settings">
    <div class="mx-auto max-w-3xl space-y-6">
      <header>
        <UiTypographyH2>Account Settings</UiTypographyH2>
        <UiTypographyP class="mt-2 text-content-muted">
          Manage your profile details, email address, appearance, and notifications.
        </UiTypographyP>
      </header>

      <!-- Profile Photo -->
      <section class="rounded-ui border border-ui-border bg-surface p-5 sm:p-6" aria-labelledby="avatar-heading">
        <div class="mb-5">
          <h3 id="avatar-heading" class="text-base font-semibold text-content">Profile Picture</h3>
          <p class="mt-1 text-sm text-content-muted">
            JPEG, PNG, or GIF up to 2 MB.
          </p>
        </div>

        <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div class="flex items-center gap-4">
            <UserProfilePicture
              :username="activeUsername"
              :profile-image-path="avatarPreviewUrl"
              :custom_dimensions="true"
              class="h-16 w-16 shrink-0"
            />
            <div class="min-w-0">
              <p class="truncate text-sm font-medium text-content">{{ activeUsername }}</p>
              <p class="text-xs text-content-muted">
                {{ selectedAvatarFile ? `Selected: ${selectedAvatarFile.name}` : 'Shown on reviews, profile, and store menus.' }}
              </p>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <label class="inline-flex cursor-pointer items-center gap-2 rounded-ui border border-ui-border bg-surface-muted px-3 py-2 text-xs font-medium text-content transition-colors hover:border-brand">
              <UiIcon name="image" size="xs" />
              <span>Choose photo</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/jpg,image/gif"
                class="sr-only"
                :disabled="isUploadingAvatar"
                @change="onAvatarFileSelected"
              >
            </label>
            <UiButton
              v-if="selectedAvatarFile"
              type="button"
              variant="primary"
              size="sm"
              :loading="isUploadingAvatar"
              loading-text="Uploading..."
              @click="submitAvatarUpload"
            >
              Upload
            </UiButton>
          </div>
        </div>

        <p v-if="avatarError" role="alert" class="mt-3 text-sm text-status-danger">{{ avatarError }}</p>
        <p v-if="avatarSuccess" role="status" class="mt-3 text-sm text-status-success">{{ avatarSuccess }}</p>
      </section>

      <!-- Profile Details -->
      <section class="rounded-ui border border-ui-border bg-surface p-5 sm:p-6" aria-labelledby="profile-heading">
        <div class="mb-5">
          <h3 id="profile-heading" class="text-base font-semibold text-content">Profile Information</h3>
          <p class="mt-1 text-sm text-content-muted">
            Update your public username and contact phone number.
          </p>
        </div>

        <div v-if="isLoadingProfile" class="grid gap-4 sm:grid-cols-2" aria-label="Loading profile details">
          <UiSkeleton height="3rem" />
          <UiSkeleton height="3rem" />
        </div>

        <form v-else class="space-y-4" @submit.prevent="submitProfileDetails">
          <p v-if="profileLoadError" role="alert" class="text-sm text-status-warning">
            {{ profileLoadError }}
          </p>
          <p v-if="profileErrorMessage" role="alert" class="text-sm text-status-danger">
            {{ profileErrorMessage }}
          </p>
          <p v-if="profileStatusMessage" role="status" class="text-sm text-status-success">
            {{ profileStatusMessage }}
          </p>

          <div class="grid gap-4 sm:grid-cols-2">
            <FormInput
              v-model:inputValue="profileForm.username"
              label="Username"
              :error="profileErrors.username"
              :disabled="isSavingProfile"
              autocomplete="username"
            />
            <FormInput
              v-model:inputValue="profileForm.phone_number"
              label="Phone number"
              :error="profileErrors.phone_number"
              :disabled="isSavingProfile"
              autocomplete="tel"
            />
          </div>

          <div class="flex justify-end">
            <UiButton type="submit" :loading="isSavingProfile" loading-text="Saving...">
              Save profile
            </UiButton>
          </div>
        </form>
      </section>

      <!-- Email Address -->
      <section class="rounded-ui border border-ui-border bg-surface p-5 sm:p-6" aria-labelledby="email-heading">
        <div class="mb-5 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 id="email-heading" class="text-base font-semibold text-content">Email Address</h3>
            <p class="mt-1 text-sm text-content-muted">
              Changing your email triggers a fresh verification link to the new address.
            </p>
          </div>
          <UiBadge :severity="isEmailVerified ? 'success' : 'warning'" size="normal">
            {{ isEmailVerified ? 'Verified' : 'Unverified' }}
          </UiBadge>
        </div>

        <p class="mb-4 text-sm text-content">
          Current email: <span class="font-medium">{{ currentEmail }}</span>
        </p>

        <form class="space-y-4" @submit.prevent="submitEmailUpdate">
          <p v-if="emailError" role="alert" class="text-sm text-status-danger">{{ emailError }}</p>
          <p v-if="emailSuccess" role="status" class="text-sm text-status-success">{{ emailSuccess }}</p>

          <div class="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div class="flex-1">
              <FormInput
                v-model:inputValue="newEmail"
                label="New email address"
                type="email"
                :error="emailError"
                :disabled="isUpdatingEmail"
                autocomplete="email"
              />
            </div>
            <UiButton type="submit" variant="outline" :loading="isUpdatingEmail" loading-text="Updating...">
              Update email
            </UiButton>
          </div>
        </form>
      </section>

      <!-- Theme -->
      <section class="rounded-ui border border-ui-border bg-surface p-5 sm:p-6" aria-labelledby="theme-heading">
        <div class="mb-5">
          <h3 id="theme-heading" class="text-base font-semibold text-content">Theme</h3>
          <p class="mt-1 text-sm text-content-muted">
            Use the toggle to switch between light and dark themes.
          </p>
        </div>
        <UiThemeToggle />
      </section>

      <!-- Notifications -->
      <section class="rounded-ui border border-ui-border bg-surface p-5 sm:p-6" aria-labelledby="notifications-heading">
        <div class="mb-5">
          <h3 id="notifications-heading" class="text-base font-semibold text-content">Notifications</h3>
          <p class="mt-1 text-sm text-content-muted">
            Choose how you receive each type of notification.
          </p>
        </div>

        <div v-if="isPreferencesLoading" class="space-y-3" aria-label="Loading notification preferences">
          <UiSkeleton v-for="row in 3" :key="row" height="3.5rem" />
        </div>

        <div v-else-if="preferencesError && !notificationTypes.length" role="alert" class="text-sm text-status-danger">
          {{ preferencesError }}
          <UiButton variant="outline" size="sm" class="mt-3" @click="loadPreferences">Try again</UiButton>
        </div>

        <div v-else-if="!notificationTypes.length" class="text-sm text-content-muted">
          No notification preferences are available.
        </div>

        <div v-else class="space-y-4">
          <p v-if="preferencesError" role="alert" class="text-sm text-status-danger">
            {{ preferencesError }}
          </p>
          <div
            v-for="type in notificationTypes"
            :key="type.key"
            class="grid gap-3 border-b border-ui-border pb-4 last:border-0 last:pb-0 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center"
          >
            <h4 class="text-sm font-medium text-content">{{ type.label }}</h4>
            <label class="inline-flex items-center gap-2 text-sm text-content-muted">
              <input
                v-model="notificationPreferences[type.key].email_enabled"
                type="checkbox"
                class="h-4 w-4 rounded border-ui-border accent-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                @change="preferencesSaved = false"
              />
              Email
            </label>
            <label class="inline-flex items-center gap-2 text-sm text-content-muted">
              <input
                v-model="notificationPreferences[type.key].app_enabled"
                type="checkbox"
                class="h-4 w-4 rounded border-ui-border accent-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                @change="preferencesSaved = false"
              />
              In-app
            </label>
          </div>

          <div class="flex justify-end pt-2">
            <p v-if="preferencesSaved" role="status" class="mr-auto self-center text-sm text-status-success">
              Preferences saved.
            </p>
            <UiButton :loading="isSavingPreferences" loading-text="Saving..." @click="savePreferences">
              Save preferences
            </UiButton>
          </div>
        </div>
      </section>
    </div>
  </LayoutsDashboard>
</template>
