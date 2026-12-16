<script lang="ts" setup>
import { computed, ref, onMounted, onUnmounted } from 'vue'
import { useI18n } from 'vue-i18n'
import type { PhotoItem } from './types/photo'
import number from '@/utils/number'
import dayjs from '@/utils/dayjs'

const isMobile = ref(false)

function checkIsMobile() {
  isMobile.value = window.innerWidth < 768
}

onMounted(() => {
  checkIsMobile()
  window.addEventListener('resize', checkIsMobile)
})

onUnmounted(() => {
  window.removeEventListener('resize', checkIsMobile)
})

const props = defineProps<{
  show: boolean
  photo?: PhotoItem
}>()

const emit = defineEmits<{
  'update:show': [value: boolean]
}>()

const { t } = useI18n()

const aspectRatio = computed(() => {
  if (!props.photo?.width || !props.photo?.height) return t('Unknown')
  return number.calculateAspectRatio(props.photo.width, props.photo.height)
})

// 关闭抽屉
function close() {
  emit('update:show', false)
}
</script>

<template>
  <!-- 桌面端抽屉 - 内容区域，通过父组件控制margin -->
  <div 
    v-if="!isMobile && show"
    class="custom-drawer-desktop"
    @click.stop
  >
    <div class="drawer-content">
      <div class="drawer-header">
        <h3 class="drawer-title">{{ t('Photo Viewer Info') }}</h3>
      </div>
      
      <div class="drawer-body">
        <!-- 基本信息 -->
        <div v-if="photo" class="info-section">
          <div class="info-item">
            <span class="info-label">{{ t('Filename') }}</span>
            <span class="info-value">{{ photo.name || t('Unnamed') }}</span>
          </div>
          
          <div class="info-item">
            <span class="info-label">{{ t('Format') }}</span>
            <span class="info-value">{{ (photo.extension || 'unknown').toUpperCase() }}</span>
          </div>
          
          <div class="info-item">
            <span class="info-label">{{ t('File Size') }}</span>
            <span class="info-value">{{ number.fileSize((photo.size || 0) * 1024) }}</span>
          </div>
          
          <div class="info-item">
            <span class="info-label">{{ t('Image Dimensions') }}</span>
            <span class="info-value">
              <template v-if="photo.width && photo.height">
                {{ photo.width }} × {{ photo.height }} {{ t('pixels') }}
              </template>
              <template v-else>{{ t('Unknown') }}</template>
            </span>
          </div>
          
          <div class="info-item">
            <span class="info-label">{{ t('Aspect Ratio') }}</span>
            <span class="info-value">{{ aspectRatio }}</span>
          </div>
          
          <div v-if="photo.created_at" class="info-item">
            <span class="info-label">{{ t('Created Time') }}</span>
            <span class="info-value">{{ dayjs(photo.created_at).format('YYYY-MM-DD HH:mm:ss') }}</span>
          </div>
          
          <!-- 如果有标签 -->
          <div v-if="photo.tags && photo.tags.length > 0" class="info-item">
            <span class="info-label">{{ t('Tags') }}</span>
            <div class="flex flex-wrap gap-2">
              <span
                v-for="tag in photo.tags"
                :key="tag.id"
                class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-white/20 text-white hover:bg-white/30 transition-colors"
              >
                {{ tag.name }}
              </span>
            </div>
          </div>
          
          <!-- 如果是公开图片 -->
          <div v-if="photo.is_public !== undefined" class="info-item">
            <span class="info-label">{{ t('Visibility') }}</span>
            <span class="info-value">{{ photo.is_public ? t('Public') : t('Private') }}</span>
          </div>
        </div>
        
        <!-- 扩展内容插槽 -->
        <div v-if="$slots.default" class="custom-content">
          <slot />
        </div>
        
        <!-- 空状态 -->
        <div v-if="!photo" class="empty-state">
          <div class="empty-text">{{ t('No photo selected') }}</div>
        </div>
      </div>
    </div>
  </div>

  <!-- 移动端抽屉 - 底部弹出，有遮罩 -->
  <div
    v-if="isMobile"
    :class="['custom-drawer-mobile', { 'show': show }]"
    @click="close"
  >
    <div class="drawer-content" @click.stop>
      <div class="drawer-header">
        <h3 class="drawer-title">{{ t('Photo Viewer Info') }}</h3>
        <button class="close-button" @click="close">
          <span class="text-white text-lg">×</span>
        </button>
      </div>
      
      <div class="drawer-body">
        <!-- 基本信息 - 移动端和PC端统一显示 -->
        <div v-if="photo" class="info-section">
          <div class="info-item">
            <span class="info-label">{{ t('Filename') }}</span>
            <span class="info-value">{{ photo.name || t('Unnamed') }}</span>
          </div>
          
          <div class="info-item">
            <span class="info-label">{{ t('Format') }}</span>
            <span class="info-value">{{ (photo.extension || 'unknown').toUpperCase() }}</span>
          </div>
          
          <div class="info-item">
            <span class="info-label">{{ t('File Size') }}</span>
            <span class="info-value">{{ number.fileSize((photo.size || 0) * 1024) }}</span>
          </div>
          
          <div class="info-item">
            <span class="info-label">{{ t('Image Dimensions') }}</span>
            <span class="info-value">
              <template v-if="photo.width && photo.height">
                {{ photo.width }} × {{ photo.height }} {{ t('pixels') }}
              </template>
              <template v-else>{{ t('Unknown') }}</template>
            </span>
          </div>
          
          <div class="info-item">
            <span class="info-label">{{ t('Aspect Ratio') }}</span>
            <span class="info-value">{{ aspectRatio }}</span>
          </div>
          
          <div v-if="photo.created_at" class="info-item">
            <span class="info-label">{{ t('Created Time') }}</span>
            <span class="info-value">{{ dayjs(photo.created_at).format('YYYY-MM-DD HH:mm:ss') }}</span>
          </div>
          
          <!-- 如果有标签 -->
          <div v-if="photo.tags && photo.tags.length > 0" class="info-item">
            <span class="info-label">{{ t('Tags') }}</span>
            <div class="flex flex-wrap gap-2">
              <span
                v-for="tag in photo.tags"
                :key="tag.id"
                class="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-white/20 text-white hover:bg-white/30 transition-colors"
              >
                {{ tag.name }}
              </span>
            </div>
          </div>
          
          <!-- 如果是公开图片 -->
          <div v-if="photo.is_public !== undefined" class="info-item">
            <span class="info-label">{{ t('Visibility') }}</span>
            <span class="info-value">{{ photo.is_public ? t('Public') : t('Private') }}</span>
          </div>
        </div>
        
        <!-- 扩展内容插槽 -->
        <div v-if="$slots.default" class="custom-content">
          <slot />
        </div>
        
        <!-- 空状态 -->
        <div v-if="!photo" class="empty-state">
          <div class="empty-text">{{ t('No photo selected') }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* 桌面端抽屉样式 */
.custom-drawer-desktop {
  @apply w-full h-full bg-white/10 backdrop-blur-md;
}

/* 移动端抽屉样式 */
.custom-drawer-mobile {
  @apply fixed inset-0 w-screen h-screen bg-black/50 z-[1002] flex items-end opacity-0 invisible;
  transition: opacity 0.3s ease-in-out, visibility 0.3s ease-in-out;
}

.custom-drawer-mobile.show {
  @apply opacity-100 visible;
}


.custom-drawer-mobile .drawer-content {
  @apply w-full rounded-t-2xl relative;
  /* 统一使用与PC端相同的毛玻璃效果 */
  background: rgba(255, 255, 255, 0.15);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  
  /* 简化的动画设置 */
  transform: translateY(100%);
  transition: transform 0.3s ease-out;
  
  /* 高度设置 */
  min-height: 200px;
  max-height: 60vh;
  overflow: hidden;
}

.custom-drawer-mobile.show .drawer-content {
  transform: translateY(0);
}

/* 抽屉内容 */
.drawer-content {
  @apply flex flex-col text-white;
  /* PC端使用固定高度，移动端自适应 */
  height: 100%;
}

/* 移动端抽屉内容自适应高度 */
.custom-drawer-mobile .drawer-content {
  height: auto;
  min-height: 200px;
}

.drawer-header {
  @apply flex justify-between items-center px-5 py-4 border-b border-white/10 shrink-0;
}

.drawer-title {
  @apply text-base font-semibold m-0 text-white;
}

.close-button {
  @apply w-7 h-7 rounded-full bg-white/10 border-none cursor-pointer flex items-center justify-center transition-colors duration-200 hover:bg-white/20;
}

.drawer-body {
  @apply overflow-y-auto px-5 py-4 flex flex-col gap-5;
  /* 移动端允许内容自适应高度 */
  flex: 0 1 auto;
}

.info-section {
  @apply flex flex-col gap-3;
}

.info-item {
  @apply flex flex-col gap-1;
}

.info-label {
  @apply text-xs text-white/70 font-medium;
}

.info-value {
  @apply text-sm text-white break-all;
}

.custom-content {
  @apply py-4 border-t border-white/10;
}

.empty-state {
  @apply flex items-center justify-center h-52 text-white/50;
}

.empty-text {
  @apply text-sm;
}

/* 移动端优化 */
@media (max-width: 768px) {
  .drawer-header {
    @apply px-4 py-3;
  }
  
  .drawer-body {
    @apply px-4 py-3 gap-4;
  }
  
  .custom-content {
    @apply py-3;
  }
}

/* 滚动条样式 */
.drawer-body::-webkit-scrollbar {
  @apply w-1;
}

.drawer-body::-webkit-scrollbar-track {
  @apply bg-white/5 rounded-sm;
}

.drawer-body::-webkit-scrollbar-thumb {
  @apply bg-white/20 rounded-sm hover:bg-white/30;
}
</style>