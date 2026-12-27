<template>
  <div class="form-radio-group">
    <!-- Label -->
    <label v-if="label" :class="labelGroupClasses" class="mb-3 block text-sm font-medium text-content" :for="fieldId">
      {{ label }}
      <span v-if="required" class="ml-1 text-status-danger">*</span>
    </label>

    <!-- Radio Options -->
    <div :class="layoutClasses">
      <div
        v-for="(option, index) in options"
        :key="getOptionValue(option)"
        class="flex items-center"
      >
        <div class="relative flex items-center">
          <!-- Hidden native radio input -->
          <input
            :id="`${fieldId}_${index}`"
            type="radio"
            :name="fieldId"
            :value="getOptionValue(option)"
            :checked="isSelected(option)"
            @change="selectOption(option)"
            :disabled="disabled"
            class="sr-only"
          />

          <!-- Custom radio button -->
          <div
            :class="radioClasses(option)"
            class="w-5 h-5 rounded-full border-2 flex items-center justify-center"
            :style="disabled ? '' : 'transition: all 200ms ease-out;'"
            @click="!disabled && selectOption(option)"
          >
            <!-- Inner dot when selected -->
            <div
              v-if="isSelected(option)"
              class="h-2.5 w-2.5 rounded-full bg-brand-foreground transition-all duration-fast"
            ></div>
          </div>

          <!-- Label -->
          <label
            :for="`${fieldId}_${index}`"
            :class="labelClasses(option)"
            class="ml-3 text-sm"
            :style="disabled ? '' : 'transition: color 200ms ease-out;'"
            @click="!disabled && selectOption(option)"
          >
            {{ getDisplayText(option) }}
          </label>
        </div>
      </div>
    </div>

    <!-- Error message -->
    <div v-if="error" class="mt-1 text-sm text-status-danger">{{ error }}</div>
  </div>
</template>

<script>
export default {
  name: 'FormRadio',
  props: {
    // Value binding
    selectedValue: {
      type: [String, Number, Boolean],
      default: null
    },

    // Options array - can be strings or objects
    options: {
      type: Array,
      required: true,
      default: () => []
    },

    // Label for the radio group
    label: {
      type: String,
      default: ''
    },

    // Error message
    error: {
      type: String,
      default: ''
    },

    // Required field indicator
    required: {
      type: Boolean,
      default: false
    },

    // Disabled state
    disabled: {
      type: Boolean,
      default: false
    },

    // Layout direction
    layout: {
      type: String,
      default: 'vertical', // 'vertical' or 'horizontal'
      validator: (value) => ['vertical', 'horizontal'].includes(value)
    }
  },

  emits: ['update:selectedValue'],

  data() {
    return {
      fieldId: `radio_${Math.random().toString(36).substr(2, 9)}`
    }
  },

  computed: {
    layoutClasses() {
      return {
        'flex flex-col gap-3': this.layout === 'vertical',
        'flex flex-row gap-6': this.layout === 'horizontal'
      }
    },

    labelGroupClasses() {
      return {
        'text-center': this.layout === 'horizontal'
      }
    },

    hasError() {
      return !!this.error
    }
  },

  methods: {
    // Get value from option (string or object)
    getOptionValue(option) {
      return typeof option === 'object' ? option.value : option
    },

    // Get display text from option (string or object)
    getDisplayText(option) {
      if (typeof option === 'object') {
        return option.label || option.text || option.name || option.value
      }
      return option
    },

    // Check if option is selected
    isSelected(option) {
      return this.getOptionValue(option) === this.selectedValue
    },

    // Select an option
    selectOption(option) {
      if (this.disabled) return

      const value = this.getOptionValue(option)
      this.$emit('update:selectedValue', value)
    },

    // Radio button classes
    radioClasses(option) {
      const isSelected = this.isSelected(option)

      if (this.disabled) {
        return {
          'cursor-not-allowed': true,
          'border-ui-border bg-surface-muted': !isSelected,
          'border-ui-border-strong bg-surface-muted': isSelected
        }
      }

      return {
        'cursor-pointer': true,
        'border-ui-border-strong bg-surface': !isSelected && !this.hasError,
        'border-brand bg-brand': isSelected,
        'border-status-danger bg-surface': this.hasError && !isSelected,
        'hover:border-brand/60': !isSelected && !this.hasError,
        'hover:border-brand hover:bg-brand': isSelected
      }
    },

    // Label classes
    labelClasses(option) {
      if (this.disabled) {
        return {
          'text-content-muted cursor-not-allowed opacity-60': true
        }
      }

      return {
        'text-content cursor-pointer': true
      }
    }
  }
}
</script>
