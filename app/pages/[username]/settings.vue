<template>
  <LayoutsDashboard mode="buyer">
    <div class="mx-auto max-w-3xl">
      <header class="mb-8">
        <UiTypographyH2>Appearance</UiTypographyH2>
        <UiTypographyP class="mt-2 text-content-muted">
          Choose how Kafinta looks on this device.
        </UiTypographyP>
      </header>

      <section class="rounded-ui border border-ui-border bg-surface p-5 sm:p-6" aria-labelledby="theme-heading">
        <div class="mb-5">
          <h3 id="theme-heading" class="text-base font-semibold text-content">Theme</h3>
          <p class="mt-1 text-sm text-content-muted">
            Use the toggle to switch between light and dark themes.
          </p>
        </div>
        <UiThemeToggle />
      </section>

      <section class="mt-6 rounded-ui border border-ui-border bg-surface p-5 sm:p-6" aria-labelledby="notifications-heading">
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
<script setup>
import { computed, onMounted, ref } from 'vue'

definePageMeta({
  middleware: ['auth'],
  requiresAuth: true,
  requiresVerification: true
});

useHead({
  title: 'Account Settings | Kafinta',
  meta: [
    { name: 'description', content: 'Manage your Kafinta account settings' }
  ]
});

const {
  preferences,
  isPreferencesLoading,
  isSavingPreferences,
  preferencesError,
  fetchPreferences,
  updatePreferences
} = useNotifications()
const notificationPreferences = ref({})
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

async function loadPreferences() {
  if (await fetchPreferences()) {
    notificationPreferences.value = JSON.parse(JSON.stringify(preferences.value))
  }
}

async function savePreferences() {
  preferencesSaved.value = await updatePreferences(notificationPreferences.value)
}

onMounted(loadPreferences)
</script>