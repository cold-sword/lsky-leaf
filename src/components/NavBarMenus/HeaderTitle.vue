<script lang="ts" setup>
const props = defineProps({
  title: {
    type: String,
    required: true,
  },
})
</script>

<template>
  <div class="truncate text-base md:text-lg font-semibold tracking-tight text-gray-800 dark:text-gray-100">
    {{ props.title }}
  </div>
</template>
