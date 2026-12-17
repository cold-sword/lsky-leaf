<script lang="ts" setup>
import { ref, nextTick, watch, computed } from 'vue'
import { useDevice } from './composables/useDevice'
import type { PhotoItem } from './types/photo'

// Props
const props = defineProps<{
  photos: PhotoItem[]
  currentPhotoId?: string | number
}>()

// Emits
const emit = defineEmits<{
  select: [photoId: string | number]
}>()

// Composables
const { isMobile } = useDevice()

// Refs
const scrollContainer = ref<HTMLDivElement>()

// 计算属性
const currentIndex = computed(() => {
  if (!props.currentPhotoId) return 0
  return props.photos.findIndex(photo => photo.id === props.currentPhotoId)
})

// 响应式缩略图尺寸
const thumbnailSize = computed(() => {
  if (isMobile.value) {
    return window.innerWidth < 480 ? 50 : 60
  }
  return 80
})

const thumbnailGap = computed(() => {
  if (isMobile.value) {
    return window.innerWidth < 480 ? 4 : 6
  }
  return 8
})

// 方法
function selectPhoto(photoId: string | number) {
  emit('select', photoId)
}

function getThumbnailUrl(photo: PhotoItem): string {
  return photo.thumbnail || photo.src
}

function scrollToCurrentPhoto() {
  if (!scrollContainer.value || currentIndex.value < 0) return
  
  nextTick(() => {
    const container = scrollContainer.value!
    const thumbnailWidth = thumbnailSize.value + thumbnailGap.value
    const containerWidth = container.clientWidth
    const scrollLeft = (currentIndex.value * thumbnailWidth) - (containerWidth / 2) + (thumbnailWidth / 2)
    
    container.scrollTo({
      left: Math.max(0, scrollLeft),
      behavior: 'smooth'
    })
  })
}

function onWheel(event: WheelEvent) {
  if (!scrollContainer.value) return
  
  // 阻止垂直滚动，转换为水平滚动
  event.preventDefault()
  scrollContainer.value.scrollLeft += event.deltaY
}

// 监听器
watch(() => props.currentPhotoId, scrollToCurrentPhoto, { immediate: true })
</script>

<template>
  <div class="thumbnail-list">
    <div 
      ref="scrollContainer"
      class="thumbnail-container"
      @wheel="onWheel"
    >
      <div
        v-for="(photo, index) in photos"
        :key="photo.id"
        class="thumbnail-item"
        :class="{
          'active': photo.id === currentPhotoId,
          'loading': !photo.src
        }"
        :style="{
          width: `${thumbnailSize}px`,
          height: `${thumbnailSize}px`
        }"
        @click="selectPhoto(photo.id)"
      >
        <div class="thumbnail-wrapper">
          <img
            :src="getThumbnailUrl(photo)"
            :alt="photo.name || `Photo ${index + 1}`"
            class="thumbnail-image"
            loading="lazy"
            draggable="false"
          />
          
          <!-- 加载中状态 -->
          <div v-if="!photo.src" class="thumbnail-loading">
            <div class="thumbnail-spinner"></div>
          </div>
          
          <!-- 当前选中指示器 -->
          <div v-if="photo.id === currentPhotoId" class="thumbnail-indicator"></div>
        </div>
        
        <!-- 图片索引 -->
        <div class="thumbnail-index">{{ index + 1 }}</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.thumbnail-list {
  position: relative;
  height: 100%;
  display: flex;
  flex-direction: column;
}

.thumbnail-container {
  flex: 1;
  display: flex;
  gap: v-bind('`${thumbnailGap}px`');
  overflow-x: auto;
  overflow-y: hidden;
  padding: 4px;
  scrollbar-width: none;
  -ms-overflow-style: none;
  scroll-behavior: smooth;
  align-items: center;
  min-height: 88px;
}

.thumbnail-container::-webkit-scrollbar {
  display: none;
}

.thumbnail-item {
  flex-shrink: 0;
  position: relative;
  cursor: pointer;
  transition: all 0.2s ease;
}

.thumbnail-item:hover {
  transform: translateY(-2px);
}

.thumbnail-item.active {
  transform: translateY(-4px);
}

.thumbnail-wrapper {
  position: relative;
  width: 100%;
  height: 100%;
  border-radius: 8px;
  overflow: hidden;
  background: rgba(255, 255, 255, 0.1);
  border: 2px solid transparent;
  transition: all 0.2s ease;
}

.thumbnail-item:hover .thumbnail-wrapper {
  border-color: rgba(255, 255, 255, 0.3);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
}

.thumbnail-item.active .thumbnail-wrapper {
  border-color: rgba(255, 255, 255, 0.8);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.5);
}

.thumbnail-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: all 0.2s ease;
}

.thumbnail-item:hover .thumbnail-image {
  transform: scale(1.05);
}

.thumbnail-loading {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.5);
}

.thumbnail-spinner {
  width: 20px;
  height: 20px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top: 2px solid white;
  border-radius: 50%;
  animation: thumbnailSpin 1s linear infinite;
}

@keyframes thumbnailSpin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.thumbnail-indicator {
  position: absolute;
  top: -2px;
  left: -2px;
  right: -2px;
  bottom: -2px;
  border: 2px solid white;
  border-radius: 10px;
  box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.3);
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0%, 100% {
    box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.3);
  }
  50% {
    box-shadow: 0 0 0 4px rgba(255, 255, 255, 0.1);
  }
}

.thumbnail-index {
  position: absolute;
  top: 2px;
  left: 2px;
  background: rgba(0, 0, 0, 0.7);
  color: white;
  font-size: 10px;
  line-height: 1;
  padding: 2px 4px;
  border-radius: 4px;
  font-weight: 500;
  opacity: 0;
  transition: opacity 0.2s ease;
}

.thumbnail-item:hover .thumbnail-index,
.thumbnail-item.active .thumbnail-index {
  opacity: 1;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .thumbnail-index {
    font-size: 9px;
    padding: 1px 3px;
  }
}

@media (max-width: 480px) {
  .thumbnail-container {
    gap: 4px;
    padding: 0 2px;
  }
}

/* 为触摸设备优化滚动 */
@media (hover: none) {
  .thumbnail-container {
    -webkit-overflow-scrolling: touch;
  }
}
</style>