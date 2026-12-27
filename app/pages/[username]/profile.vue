<template>
  <LayoutsDashboard mode="buyer" page-title="My Profile">
    <div class="block gap-8 lg:flex">
      <div class="grid w-full gap-5 lg:w-2/5">
        <div class="rounded-ui border border-ui-border bg-surface p-6">
          <div class="relative mx-auto flex w-fit justify-center">
            <UserProfilePicture :username="username" :custom_dimensions="true" class="h-36 w-36" />
          </div>
          <UiTypographyH3 class="mt-4 mb-3 text-center">{{ username }}</UiTypographyH3>

          <!-- User Roles -->
          <div class="mb-4 flex justify-center">
            <UserProfileRoles />
          </div>

          <div class="grid grid-cols-1 gap-4 border-t border-ui-border pt-4">
            <div class="flex items-center justify-between gap-3">
              <div class="flex items-center gap-3">
                <UiIcon name="map-pin" size="md" class="text-content-muted" />
                <UiTypographyP class="text-content-muted">Nationality</UiTypographyP>
              </div>
              <UiTypographyP>Nigerian</UiTypographyP>
            </div>
            <div class="flex items-center justify-between gap-3">
              <div class="flex items-center gap-3">
                <UiIcon name="profile" size="md" class="text-content-muted" />
                <UiTypographyP class="text-content-muted">Member since</UiTypographyP>
              </div>
              <UiTypographyP>{{ memberSince }}</UiTypographyP>
            </div>
          </div>
        </div>
      </div>

      <div class="mt-8 w-full lg:mt-0 lg:w-3/5">
        <div class="rounded-ui border border-ui-border bg-surface p-6">
          <div class="mb-3 flex items-center justify-between gap-3">
            <UiTypographyH3>Account</UiTypographyH3>
            <UiButton
              variant="outline"
              size="sm"
              :to="{ name: 'username-settings', params: { username } }"
            >
              Edit in Settings
            </UiButton>
          </div>
          <dl class="space-y-3 border-t border-ui-border pt-4 text-sm">
            <div class="flex items-center justify-between gap-4">
              <dt class="text-content-muted">Email</dt>
              <dd class="font-medium text-content">{{ authStore.user?.email || 'Not provided' }}</dd>
            </div>
            <div v-if="(authStore.user as any)?.phone_number" class="flex items-center justify-between gap-4">
              <dt class="text-content-muted">Phone</dt>
              <dd class="font-medium text-content">{{ (authStore.user as any).phone_number }}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  </LayoutsDashboard>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '~/stores/auth'

definePageMeta({
  middleware: ['auth'],
  requiresAuth: true,
  requiresVerification: true
})

useHead({
  title: 'My Profile | Kafinta',
  meta: [
    { name: 'description', content: 'View and manage your Kafinta profile' }
  ]
})

const route = useRoute()
const authStore = useAuthStore()

const username = computed(() => {
  return String(route.params.username || authStore.user?.username || 'User')
})

const memberSince = computed(() => {
  const createdAt = (authStore.user as any)?.created_at
  if (!createdAt) return 'Member'
  return new Date(createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
})
</script>
