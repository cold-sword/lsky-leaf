<script lang="ts" setup>
import { ref, watch, nextTick, computed, onMounted } from 'vue'
import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome"
import ThumbnailList from './ThumbnailList.vue'
import PhotoDrawer from './PhotoDrawer.vue'
import { useDevice } from './composables/useDevice'
import { useImageViewer } from './composables/useImageViewer'
import { useKeyboard } from './composables/useKeyboard'
import type { PhotoItem, PhotoViewerConfig } from './types/photo'

const props = withDefaults(defineProps<{
  show: boolean
  photos: PhotoItem[]
  currentPhotoId?: string | number
  config?: PhotoViewerConfig
}>(), {
  config: () => ({
    showThumbnails: true,
    showDrawer: true,
    drawerConfig: { defaultOpen: false },
    controls: {
      showClose: true,
      showInfo: true,
      showNavigation: true
    }
  })
})

const emit = defineEmits<{
  'update:show': [value: boolean]
  'update:currentPhotoId': [id: string | number]
  'photo:change': [photo: PhotoItem]
  'photo:load': [photo: PhotoItem]
  'photo:error': [photo: PhotoItem, error: Error]
  'drawer:toggle': [open: boolean]
}>()

const { isMobile } = useDevice()
const viewer = useImageViewer(computed(() => props.photos), computed(() => props.currentPhotoId))

const showInfoDrawer = ref(false)
const isHoveringImageArea = ref(false)

const canGoPrevious = computed(() => viewer.currentIndex.value > 0)
const canGoNext = computed(() => viewer.currentIndex.value < props.photos.length - 1)

function close() {
  emit('update:show', false)
}

function selectPhoto(photoId: string | number) {
  emit('update:currentPhotoId', photoId)
}

function goToPrevious() {
  if (canGoPrevious.value) {
    const newIndex = viewer.goToPrevious()
    const newPhoto = props.photos[newIndex]
    if (newPhoto) {
      emit('update:currentPhotoId', newPhoto.id)
    }
  }
}

function goToNext() {
  if (canGoNext.value) {
    const newIndex = viewer.goToNext()
    const newPhoto = props.photos[newIndex]
    if (newPhoto) {
      emit('update:currentPhotoId', newPhoto.id)
    }
  }
}

function toggleInfoDrawer() {
  showInfoDrawer.value = !showInfoDrawer.value
  emit('drawer:toggle', showInfoDrawer.value)
}

function setDefaultDrawerState() {
  if (isMobile.value) {
    showInfoDrawer.value = false
  } else {
    showInfoDrawer.value = props.config.drawerConfig?.defaultOpen ?? false
  }
}
useKeyboard({
  onEscape: close,
  onArrowLeft: goToPrevious,
  onArrowRight: goToNext,
  onSpace: toggleInfoDrawer
})

onMounted(() => {
  setDefaultDrawerState()
})
watch(() => props.show, (newShow) => {
  if (newShow) {
    viewer.resetImageState()
    setDefaultDrawerState()
    nextTick(() => {
      document.body.style.overflow = 'hidden'
    })
  } else {
    document.body.style.overflow = ''
    showInfoDrawer.value = false
  }
})

watch(() => props.currentPhotoId, () => {
  viewer.resetImageState()
})

watch(() => viewer.currentPhoto.value, (newPhoto) => {
  if (newPhoto) {
    emit('photo:change', newPhoto)
  }
}, { immediate: true })
</script>

<template>
  <Teleport to="body">
    <div v-if="show" class="photo-viewer">
      <div class="photo-viewer-backdrop" @click="close"></div>
      
      <div 
        class="photo-viewer-bg"
        :style="{ backgroundImage: `url(${viewer.currentPhoto.value?.thumbnail || viewer.currentPhoto.value?.src})` }"
      ></div>
      <div v-if="!isMobile" class="photo-viewer-desktop" :class="{ 'has-drawer': showInfoDrawer }">
        <div class="photo-viewer-main">
          <div class="photo-viewer-top-left">
            <slot name="top-left" :photo="viewer.currentPhoto.value" />
          </div>
          
          <div class="photo-viewer-top-right">
            <div class="flex gap-2">
              <slot name="top-right" :photo="viewer.currentPhoto.value"></slot>
              
              <button
                v-if="config.controls?.showInfo && config.showDrawer"
                class="viewer-button info-button"
                @click="toggleInfoDrawer"
              >
                <FontAwesomeIcon 
                  icon="fa-solid fa-info" 
                  class="text-sm text-white"
                />
              </button>
              
              <button
                v-if="config.controls?.showClose"
                class="viewer-button close-button"
                @click="close"
              >
                <FontAwesomeIcon 
                  icon="fa-solid fa-times" 
                  class="text-sm text-white"
                />
              </button>
            </div>
          </div>
          <div 
            ref="viewer.containerRef"
            class="photo-viewer-image-container"
            @wheel="viewer.handleWheel"
            @dblclick="viewer.handleDoubleClick"
            @mouseenter="isHoveringImageArea = true"
            @mouseleave="isHoveringImageArea = false"
          >
            <button
              v-if="config.controls?.showNavigation && canGoPrevious && (isMobile || isHoveringImageArea)"
              class="photo-viewer-nav photo-viewer-nav-prev"
              @click="goToPrevious"
              @dblclick.stop
            >
              <FontAwesomeIcon 
                icon="fa-solid fa-chevron-left" 
                class="text-white text-sm"
              />
            </button>
            
            <button
              v-if="config.controls?.showNavigation && canGoNext && (isMobile || isHoveringImageArea)"
              class="photo-viewer-nav photo-viewer-nav-next"
              @click="goToNext"
              @dblclick.stop
            >
              <FontAwesomeIcon 
                icon="fa-solid fa-chevron-right" 
                class="text-white text-sm"
              />
            </button>
            
            <img
              ref="viewer.imageRef"
              :src="viewer.currentPhoto.value?.src"
              :alt="viewer.currentPhoto.value?.name || 'Photo'"
              class="photo-viewer-image"
              :style="viewer.imageTransform.value"
              draggable="false"
              @load="viewer.handleImageLoad"
              @error="(e) => emit('photo:error', viewer.currentPhoto.value!, new Error('Image failed to load'))"
              @mousedown="viewer.handleMouseDown"
              @dragstart.prevent
              @drag.prevent
              @dragend.prevent
            />
          </div>
          
          <div v-if="config.showThumbnails" class="photo-viewer-bottom">
            <ThumbnailList
              :photos="photos"
              :current-photo-id="currentPhotoId"
              @select="selectPhoto"
            />
          </div>
        </div>
        
        <div 
          v-if="config.showDrawer"
          class="photo-viewer-drawer"
          :class="{ 'show': showInfoDrawer }"
        >
          <div class="photo-drawer-container">
            <PhotoDrawer
              :show="showInfoDrawer"
              :photo="viewer.currentPhoto.value"
              :config="config.drawerConfig"
            >
              <slot name="drawer-content" :photo="viewer.currentPhoto.value" />
            </PhotoDrawer>
          </div>
        </div>
      </div>
      
      <div v-else class="photo-viewer-mobile">
        <div class="photo-viewer-top-left">
          <slot name="top-left" :photo="viewer.currentPhoto.value" />
        </div>
        
        <div class="photo-viewer-top-right">
          <div class="flex gap-2">
            <slot name="top-right" :photo="viewer.currentPhoto.value"></slot>
            
            <button
              v-if="config.controls?.showInfo && config.showDrawer"
              class="viewer-button info-button"
              @click="toggleInfoDrawer"
            >
              <FontAwesomeIcon 
                icon="fa-solid fa-info" 
                class="text-sm text-white"
              />
            </button>
            
            <button
              v-if="config.controls?.showClose"
              class="viewer-button close-button"
              @click="close"
            >
              <FontAwesomeIcon 
                icon="fa-solid fa-times" 
                class="text-sm text-white"
              />
            </button>
          </div>
        </div>
        <div 
          ref="viewer.containerRef"
          class="photo-viewer-image-container"
          @wheel="viewer.handleWheel"
          @dblclick="viewer.handleDoubleClick"
          @touchstart="viewer.handleTouchStart"
          @touchmove="viewer.handleTouchMove"
          @touchend="viewer.handleTouchEnd"
        >
          <!-- 左右导航按钮 -->
          <button
            v-if="config.controls?.showNavigation && canGoPrevious"
            class="photo-viewer-nav photo-viewer-nav-prev"
            @click="goToPrevious"
            @dblclick.stop
          >
            <FontAwesomeIcon 
              icon="fa-solid fa-chevron-left" 
              class="text-white text-sm"
            />
          </button>
          
          <button
            v-if="config.controls?.showNavigation && canGoNext"
            class="photo-viewer-nav photo-viewer-nav-next"
            @click="goToNext"
            @dblclick.stop
          >
            <FontAwesomeIcon 
              icon="fa-solid fa-chevron-right" 
              class="text-white text-sm"
            />
          </button>
          
          <!-- 图片 -->
          <img
            ref="viewer.imageRef"
            :src="viewer.currentPhoto.value?.src"
            :alt="viewer.currentPhoto.value?.name || 'Photo'"
            class="photo-viewer-image"
            :style="viewer.imageTransform.value"
            draggable="false"
            @load="viewer.handleImageLoad"
            @error="(e) => emit('photo:error', viewer.currentPhoto.value!, new Error('Image failed to load'))"
            @mousedown="viewer.handleMouseDown"
            @dragstart.prevent
            @drag.prevent
            @dragend.prevent
          />
        </div>
        
        <!-- 底部缩略图列表 -->
        <div v-if="config.showThumbnails" class="photo-viewer-bottom">
          <ThumbnailList
            :photos="photos"
            :current-photo-id="currentPhotoId"
            @select="selectPhoto"
          />
        </div>
        
        <!-- 移动端抽屉 -->
        <PhotoDrawer
          v-if="config.showDrawer"
          :show="showInfoDrawer"
          :photo="viewer.currentPhoto.value"
          :config="config.drawerConfig"
          @update:show="showInfoDrawer = $event"
        >
          <slot name="drawer-content" :photo="viewer.currentPhoto.value" />
        </PhotoDrawer>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.photo-viewer {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  height: 100dvh;
  z-index: 1000;
}
.photo-viewer-backdrop {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: transparent;
  cursor: pointer;
  z-index: 1;
}

.photo-viewer-bg {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
  filter: blur(12px);
  transform: scale(1.1);
}

.photo-viewer-bg::after {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.85);
}
.viewer-button {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: rgba(107, 114, 128, 0.8);
  border: none;
  color: white;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background-color 0.2s;
}

.viewer-button:hover {
  background: rgba(107, 114, 128, 0.6);
}
.photo-viewer-desktop {
  display: flex;
  width: 100%;
  height: 100%;
  position: relative;
  z-index: 10;
}

.photo-viewer-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  position: relative;
  transition: all 0.3s ease;
  overflow: hidden;
}

.photo-viewer-drawer {
  width: 0;
  height: 100vh;
  background: transparent;
  flex-shrink: 0;
  overflow: hidden;
  transition: width 0.3s ease;
  z-index: 20;
  position: relative;
}

.photo-viewer-drawer.show {
  width: 320px;
}

/* 抽屉容器样式 */
.photo-drawer-container {
  width: 320px;
  height: 100%;
  opacity: 0;
  transform: translateX(100%);
  transition: opacity 0.3s ease, transform 0.3s ease;
}

.photo-viewer-drawer.show .photo-drawer-container {
  opacity: 1;
  transform: translateX(0);
}

/* 抽屉关闭时禁用交互 */
.photo-viewer-drawer:not(.show) {
  pointer-events: none;
}
.photo-viewer-desktop .photo-viewer-top-left,
.photo-viewer-desktop .photo-viewer-top-right {
  position: absolute;
  top: 24px;
  z-index: 20;
  display: flex;
  gap: 8px;
  align-items: center;
}

.photo-viewer-desktop .photo-viewer-top-left {
  left: 24px;
}

.photo-viewer-desktop .photo-viewer-top-right {
  right: 24px;
}
.photo-viewer-mobile {
  width: 100%;
  height: 100%;
  position: relative;
  z-index: 10;
  display: flex;
  flex-direction: column;
}

/* 移动端按钮定位 */
.photo-viewer-top-left,
.photo-viewer-top-right {
  position: absolute;
  top: 24px;
  z-index: 10;
  display: flex;
  gap: 8px;
  align-items: center;
}

.photo-viewer-top-left {
  left: 24px;
}

.photo-viewer-top-right {
  right: 24px;
}

/* 图片显示区域 */
.photo-viewer-image-container {
  flex: 1;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  cursor: grab;
}

.photo-viewer-image-container:active {
  cursor: grabbing;
}

.photo-viewer-image {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  transition: transform 0.2s ease-out;
  user-select: none;
}

/* 导航按钮 */
.photo-viewer-nav {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: rgba(107, 114, 128, 0.8);
  border: none;
  color: white;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
  z-index: 15;
  opacity: 1;
}

.photo-viewer-nav:hover {
  background: rgba(107, 114, 128, 0.9);
}

.photo-viewer-nav-prev {
  left: 24px;
}

.photo-viewer-nav-next {
  right: 24px;
}

/* 底部缩略图区域 */
.photo-viewer-bottom {
  height: 100px;
  padding: 8px;
  padding-bottom: max(8px, env(safe-area-inset-bottom));
  background: rgba(0, 0, 0, 0.3);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
}

/* 移动端适配 */
@media (max-width: 768px) {
  .photo-viewer-top-left,
  .photo-viewer-top-right {
    top: 16px;
  }
  
  .photo-viewer-top-left {
    left: 16px;
  }
  
  .photo-viewer-top-right {
    right: 16px;
  }
  
  .photo-viewer-nav {
    width: 40px;
    height: 40px;
  }
  
  .photo-viewer-nav-prev {
    left: 16px;
  }
  
  .photo-viewer-nav-next {
    right: 16px;
  }
  
  .photo-viewer-bottom {
    height: 80px;
    padding: 4px;
    padding-bottom: max(4px, env(safe-area-inset-bottom));
  }
}
</style>