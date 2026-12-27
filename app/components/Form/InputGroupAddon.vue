<template>
  <div
    :class="addonClasses"
    class="flex items-center justify-center px-3"
    :style="inputGroup.disabled ? '' : 'transition: all 300ms ease-out;'"
    @click="handleClick"
  >
    <slot />
  </div>
</template>

<script>
export default {
  name: "InputGroupAddon",
  props: {
    position: {
      type: String,
      default: 'auto',
      validator: (value) => ['left', 'right', 'auto'].includes(value)
    },
    clickable: {
      type: Boolean,
      default: false
    }
  },

  inject: {
    inputGroup: {
      default: () => ({
        size: 'normal',
        error: false,
        disabled: false
      })
    }
  },

  computed: {
    addonClasses() {
      const sizeClasses = {
        small: 'py-2 text-sm',
        normal: 'py-3 text-base',
        large: 'py-4 text-lg'
      }

      if (this.inputGroup.disabled) {
        return [
          'border-r border-l border-ui-border',
          sizeClasses[this.inputGroup.size],
          'bg-surface-muted text-content-muted cursor-not-allowed opacity-60',
          this.inputGroup.error ? 'text-status-danger/60' : '',
          'first:border-l-0 last:border-r-0'
        ].filter(Boolean).join(' ')
      }

      return [
        'border-r border-l border-ui-border',
        sizeClasses[this.inputGroup.size],
        'bg-surface-muted',
        this.inputGroup.error ? 'text-status-danger' : 'text-content',
        this.clickable ? 'cursor-pointer hover:bg-surface-subtle hover:text-brand' : '',
        'first:border-l-0 last:border-r-0'
      ].filter(Boolean).join(' ')
    }
  },

  methods: {
    handleClick(event) {
      if (this.clickable && !this.inputGroup.disabled) {
        this.$emit('click', event)
      }
    }
  }
}
</script>
