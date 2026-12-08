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
      title="Earnings & payout reporting isn't available yet"
      description="Live payout balances, cleared funds, and withdrawal history require a backend payout contract that isn't live yet. You can view your per-order share on the Orders page."
      action-label="View Seller Orders"
      @action="router.push({ name: 'username-selling-orders', params: { username } })"
    />
  </LayoutsDashboard>
</template>
