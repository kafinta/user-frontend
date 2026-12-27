<script setup lang="ts">
import { computed } from 'vue'
import { useAuthStore } from '~/stores/auth'
import { resolveBackendAssetUrl } from '~/utils/assetUrl'

const props = withDefaults(defineProps<{
  username?: string
  custom_dimensions?: boolean
  large_dimensions?: boolean
  profileImagePath?: string
}>(), {
  username: '',
  custom_dimensions: false,
  large_dimensions: false,
  profileImagePath: ''
})

const authStore = useAuthStore()
const runtimeConfig = useRuntimeConfig()

const sizeClass = computed(() => {
  if (props.large_dimensions) return 'h-10 aspect-square'
  if (props.custom_dimensions) return 'aspect-square h-full w-full'
  return 'h-8 w-8'
})

const resolvedImageUrl = computed(() => {
  const raw = props.profileImagePath || (authStore.user as any)?.profile_picture || ''
  return resolveBackendAssetUrl(raw, runtimeConfig.public.base_url)
})

const initial = computed(() => {
  const label = props.username || authStore.user?.username || 'U'
  return label.charAt(0).toUpperCase()
})
</script>

<template>
  <div>
    <img
      v-if="resolvedImageUrl"
      :src="resolvedImageUrl"
      :alt="username ? `${username} profile picture` : 'Profile picture'"
      :class="[sizeClass, 'rounded-full border border-ui-border object-cover transition-transform duration-ui']"
    >
    <div
      v-else
      :class="[sizeClass, 'flex items-center justify-center rounded-full bg-brand text-center font-bold uppercase text-brand-foreground']"
    >
      {{ initial }}
    </div>
  </div>
</template>
