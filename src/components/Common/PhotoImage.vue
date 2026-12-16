<script setup lang="ts">
import { ref } from 'vue'

const props = defineProps({
  src: {
    type: String,
    required: true
  },
  alt: {
    type: String,
    default: ''
  },
  placeholderText: {
    type: String,
    default: '努力加载中...'
  },
  aspectRatio: {
    type: String,
    default: 'auto'
  }
})

const imageLoading = ref(true)
const imageError = ref(false)
const imageRef = ref<HTMLImageElement>()

function onImageLoad() {
  imageLoading.value = false
  imageError.value = false
}

function onImageError() {
  imageLoading.value = false
  imageError.value = true
}

function getPlaceholderHeight() {
  return '200px'
}
</script>

<template>
  <div class="photo-image-container relative w-full">
    <div 
      v-if="imageLoading || imageError"
      class="absolute inset-0 bg-gray-100 dark:bg-gray-700 rounded-sm flex items-center justify-center"
      :style="{ minHeight: getPlaceholderHeight() }"
    >
      <div v-if="imageLoading" class="text-gray-500 dark:text-gray-400 text-xs text-center px-2">
        {{ placeholderText }}
      </div>
      <div v-else-if="imageError" class="text-gray-500 dark:text-gray-400 text-xs text-center px-2">
        加载失败
      </div>
    </div>

    <img 
      ref="imageRef"
      :src="src" 
      :alt="alt"
      class="w-full h-auto object-cover rounded-sm transition-opacity duration-300"
      :class="{ 
        'opacity-0': imageLoading || imageError, 
        'opacity-100': !imageLoading && !imageError 
      }"
      loading="lazy"
      @load="onImageLoad"
      @error="onImageError"
    />
  </div>
</template>

<style scoped>
.photo-image-container {
  position: relative;
  overflow: hidden;
}
</style>