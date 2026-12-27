<template>
  <h1 :class="color === 'primary' ? 'text-brand' : color === 'white' ? 'text-white' : 'text-content'" class="text-4xl md:text-5xl xl:text-6xl font-bold"><slot/></h1>
</template>
<script>
  export default {
    props: {
      color: String
    }
  }
</script>