<template>
  <div class="flex items-center gap-1" role="img" :aria-label="`Rated ${review} out of 5`">
    <UiIcon
      v-for="star in 5"
      :key="star"
      name="star"
      size="sm"
      :class="getStarClass(star)"
    />
  </div>
</template>
<script>
export default {
  props: {
    review: {
      type: Number,
      default: 0
    }
  },
  methods: {
    getStarClass(star) {
      return Math.round(this.review) >= star
        ? 'text-brand fill-current'
        : 'text-content-muted fill-none'
    },
  },
}
</script>