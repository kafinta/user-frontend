<template>
  <p :class="[color === 'primary' ? 'text-brand' : color === 'white' ? 'text-white' : 'text-content', small_text ? 'text-sm 2xl:text-base' : 'text-sm md:text-base 2xl:text-lg']" class="font-normal">
    <slot/>
  </p>
</template>
<script>
  export default {
    props: {
      color: String,
      small_text: Boolean
    }
  }
</script>