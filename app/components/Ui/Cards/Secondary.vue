<template>
  <nuxt-link to="" class="cursor-pointer group w-full">
    <div class="">
      <div class="background rounded-t-xl aspect-[1/0.6] w-full transform ease-in-out duration-500" :style="{ background:`url(${backgroundImagePath})`}"></div>

      <div class="flex w-full items-center gap-3 rounded-b-ui-lg border-t border-ui-border bg-surface-muted px-5 py-2">
        <slot/>
        <div>
          <UiTypographyP class="text-left">{{title}}</UiTypographyP>
          <p class="text-left text-xs text-content-muted">by Kafinta</p>
        </div>
      </div>
    </div>
  </nuxt-link>
</template>

<script>
export default {
  props: {
    backgroundImagePath: String,
    title: String,
    urlPath: String,
    profileImagePath: String
  },


}
</script>

<style>
  .background {
    background-position: center center !important;
    background-size: cover !important;
    background-repeat: no-repeat !important;
  }

  .profile_background {
    height: 2rem;
    width: 2rem;
    background-position: center center !important;
    background-size: cover !important;
    background-repeat: no-repeat !important;
  }
</style>