<template>
  <div :class="containerClasses" class="flex w-full" :style="disabled ? '' : 'transition: all 300ms ease-out;'">
    <slot />
  </div>
</template>

<script>
export default {
  name: "InputGroup",
  props: {
    size: {
      type: String,
      default: 'normal',
      validator: (value) => ['small', 'normal', 'large'].includes(value)
    },
    fluid: {
      type: Boolean,
      default: true
    },
    error: {
      type: Boolean,
      default: false
    },
    disabled: {
      type: Boolean,
      default: false
    }
  },

  computed: {
    containerClasses() {
      const sizeClasses = {
        small: 'text-sm',
        normal: 'text-base',
        large: 'text-lg'
      }

      if (this.disabled) {
        return [
          'relative overflow-hidden rounded-ui border',
          sizeClasses[this.size],
          this.fluid ? 'w-full' : 'w-auto',
          'border-ui-border bg-surface-muted cursor-not-allowed opacity-60',
          this.error ? 'border-status-danger/60' : ''
        ].filter(Boolean).join(' ')
      }

      return [
        'relative overflow-hidden rounded-ui border',
        sizeClasses[this.size],
        this.fluid ? 'w-full' : 'w-auto',
        this.error ? 'border-status-danger' : 'border-ui-border',
        !this.error ? 'focus-within:border-brand' : '',
        'bg-surface'
      ].filter(Boolean).join(' ')
    }
  },

  provide() {
    return {
      inputGroup: {
        size: this.size,
        error: this.error,
        disabled: this.disabled
      }
    }
  }
}
</script>

<style scoped>
/* Remove borders from child inputs to create seamless appearance */
:deep(input) {
  border: none !important;
  outline: none !important;
  box-shadow: none !important;
  border-radius: 0 !important;
}

/* Ensure proper focus states are handled by the container */
:deep(input:focus) {
  border: none !important;
  outline: none !important;
  box-shadow: none !important;
}
</style>
