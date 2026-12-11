<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '~/stores/auth'

definePageMeta({
  middleware: ['auth'],
  requiresAuth: true,
  requiresVerification: true,
  requiresSeller: true
})

useHead({
  title: 'Earnings | Kafinta',
  meta: [
    { name: 'description', content: 'Track your earnings and manage withdrawals on Kafinta' }
  ]
})

const router = useRouter()
const authStore = useAuthStore()
const username = computed(() => authStore.user?.username || 'user')
</script>

<template>
  <LayoutsDashboard mode="seller" page-title="Earnings Overview">
    <UiResponse
      status="warning"
      title="Earnings & payout reporting isn't integrated yet"
      description="The backend earnings and payout endpoints are live, but this reporting interface is still awaiting frontend integration. You can view your per-order share on the Orders page."
      action-label="View Seller Orders"
      @action="router.push({ name: 'username-selling-orders', params: { username } })"
    />
  </LayoutsDashboard>
</template>
