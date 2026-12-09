<template>
  <AuthFrame
    :title="challengeToken ? 'Verify your identity' : 'Welcome back'"
    :description="challengeToken ? 'Enter the code sent to your email or use a recovery code.' : 'Enter your details to resume your session.'"
  >
      <form v-if="!challengeToken" @submit.prevent="handleSignin" class="grid gap-4">
        <FormInput
          label="Email"
          type="email"
          v-model:inputValue="email"
          autocomplete="email"
          class="w-full"
          :error="errors.email ? (Array.isArray(errors.email) ? errors.email.join(' ') : (typeof errors.email === 'string' ? errors.email : '')) : undefined"
        />
        <FormInput
          label="Password"
          type="password"
          v-model:inputValue="password"
          autocomplete="current-password"
          class="w-full"
          :error="errors.password ? (Array.isArray(errors.password) ? errors.password.join(' ') : (typeof errors.password === 'string' ? errors.password : '')) : undefined"
        />
        <div class="flex justify-between items-center mb-5">
          <NuxtLink to="/auth/forgot" class="text-sm text-content-muted transition-colors duration-ui hover:text-brand">Forgot password?</NuxtLink>
          <FormCheckbox
            v-model="remember_me"
            binary
            size="small"
            label="Remember Me?"
          />
        </div>
        <FormButton :loading="buttonLoading" loading-text="Signing in...">Sign In</FormButton>
        <p class="text-sm text-content-muted text-center">
          Not a member yet?
          <NuxtLink to="/auth/signup" class="transition-colors duration-ui hover:text-brand">
            Create Account
          </NuxtLink>
        </p>
      </form>

      <form v-else @submit.prevent="handleLoginChallenge" class="grid gap-4">
        <p class="text-sm text-content-muted">
          Enter the six-digit code sent to {{ email }}, or enter a recovery code.
        </p>
        <FormInput
          label="Authentication code"
          type="text"
          v-model:inputValue="challengeCode"
          autocomplete="one-time-code"
          class="w-full"
          :error="errors.code || undefined"
        />
        <FormButton :loading="buttonLoading" loading-text="Verifying...">
          Verify and Sign In
        </FormButton>
        <button
          type="button"
          class="text-sm text-content-muted transition-colors duration-ui hover:text-brand"
          @click="returnToSignin"
        >
          Back to sign in
        </button>
      </form>

      <AuthOAuthButtons v-if="!challengeToken" />
  </AuthFrame>
</template>

<script setup>
definePageMeta({
  middleware: ['auth'],
  authOnly: true  // Only accessible when NOT authenticated, else redirect to dashboard
});

useHead({
  title: 'Login | Kafinta',
  meta: [
    { name: 'description', content: 'Sign in to your Kafinta account to buy and sell products' }
  ]
});

import { useRoute, useRouter } from 'vue-router';
import { ref, computed } from "vue";
import { useAuthStore } from '~/stores/auth';
import { useAppToast } from "~/utils/toastify";
import { useAuth } from '~/composables/useAuth';
import { useAuthApi } from '~/composables/useAuthApi';

const toast = useAppToast();
const authStore = useAuthStore();
// Use a separate loading state for the button instead of the auth store's loading state
const buttonLoading = ref(false);
const router = useRouter();
const route = useRoute();

// Check if there's a redirect parameter in the URL
const redirectPath = computed(() => {
  return route.query.redirect ? String(route.query.redirect) : null;
});

const errors = ref({});
const email = ref('');
const password = ref('');
const remember_me = ref(true); // Default to true for now
const challengeToken = ref('');
const challengeCode = ref('');

const auth = useAuth();
const authApi = useAuthApi();

async function completeSignin(response) {
  let authenticatedResponse = response;
  if (response.data?.user) {
    authApi.handleAuthSuccess(response);
  } else {
    authenticatedResponse = await authApi.fetchProfile();
    if (authenticatedResponse.status !== 'success' || !authenticatedResponse.data?.user) {
      throw new Error('Unable to verify your sign-in session. Please try again.');
    }
  }

  toast.success(response.message || 'Signed in successfully');

  // Transfer guest cart items to authenticated user's cart
  const { useGuestCart } = await import('~/composables/useGuestCart');
  const { useCartApi } = await import('~/composables/useCartApi');
  const guestCart = useGuestCart();
  const cartApi = useCartApi();

  guestCart.loadCart();
  if (guestCart.items.value.length > 0) {
    try {
      await cartApi.transferGuestCart(guestCart.items.value);
      guestCart.clearCart();
      toast.success('Your cart items have been transferred');
    } catch (error) {
      console.error('Failed to transfer guest cart:', error);
      // Don't block login if cart transfer fails
    }
  }

  const needsVerification = response.data?.email_verification_required || !authStore.isVerified;
  if (needsVerification) {
    await router.push('/auth/verify-email/code');
  } else {
    await auth.navigateToDashboard(redirectPath.value || undefined);
  }
}

async function handleSignin() {
  try {
    buttonLoading.value = true;
    errors.value = {};

    let hasError = false;
    if (!email.value) {
      errors.value.email = 'Email is required.';
      hasError = true;
    }
    if (!password.value) {
      errors.value.password = 'Password is required.';
      hasError = true;
    }

    if (hasError) {
      toast.error('Please enter your email and password');
      return;
    }

    const response = await useCustomFetch('/api/user/login', {
      method: 'POST',
      body: {
        email: email.value,
        password: password.value,
        remember_me: remember_me.value
      },
      suppressAuthError: true // Suppress session expired toast on login page
    });

    if (response.status === 'success') {
      if (response.data?.requires_2fa) {
        if (!response.data.challenge_token) {
          throw new Error('The sign-in challenge response is missing its token.');
        }
        challengeToken.value = response.data.challenge_token;
        challengeCode.value = '';
      } else {
        await completeSignin(response);
      }
    } else {
      errors.value = response.errors || {};
      toast.error(response.message || 'Login failed');
    }
  } catch (err) {
    console.error('Login error:', err);
    errors.value = err?.data?.errors || {};
    // Extract backend error message from the error response
    const errorMessage = err?.data?.message || err?.message || 'An unexpected error occurred';
    toast.error(errorMessage);
  } finally {
    buttonLoading.value = false;
  }
}

async function handleLoginChallenge() {
  const code = challengeCode.value.trim();
  errors.value = {};
  if (!code) {
    errors.value.code = 'Enter your authentication or recovery code.';
    return;
  }

  try {
    buttonLoading.value = true;
    const response = await authApi.completeLoginChallenge(challengeToken.value, code);
    if (response.status !== 'success') {
      const errorMessage = response.message || 'Unable to verify the authentication code.';
      errors.value.code = errorMessage;
      toast.error(errorMessage);
      return;
    }

    await completeSignin(response);
  } catch (err) {
    const errorMessage = err?.data?.message || err?.message || 'Unable to verify the authentication code.';
    errors.value = { ...err?.data?.errors, code: errorMessage };
    toast.error(errorMessage);
  } finally {
    buttonLoading.value = false;
  }
}

function returnToSignin() {
  challengeToken.value = '';
  challengeCode.value = '';
  errors.value = {};
}
</script>
