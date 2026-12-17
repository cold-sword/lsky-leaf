<script lang="ts" setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useDevice } from './composables/useDevice'
import type { PhotoItem, DrawerConfig } from './types/photo'
import number from '@/utils/number'
import str from '@/utils/str'
import dayjs from '@/utils/dayjs'

// Props
const props = defineProps<{
  show: boolean
  photo?: PhotoItem
  config?: DrawerConfig
}>()

// Emits
const emit = defineEmits<{
  'update:show': [value: boolean]
}>()

// Composables
const { isMobile } = useDevice()
const { t, locale } = useI18n()

// 计算属性
const drawerTitle = computed(() => props.config?.title || t('Photo Viewer Info'))

const aspectRatio = computed(() => {
  if (!props.photo?.width || !props.photo?.height) return t('Unknown')
  return number.calculateAspectRatio(props.photo.width, props.photo.height)
})

// 默认显示字段配置
const defaultFields = computed(() => [
  {
    key: 'name',
    label: t('Filename'),
    formatter: (value: any) => value || t('Unnamed'),
    show: () => true
  },
  {
    key: 'extension',
    label: t('Format'),
    formatter: (value: any) => str.formatExtension(value),
    show: () => true
  },
  {
    key: 'size',
    label: t('File Size'),
    formatter: (value: any) => number.fileSize(value * 1024),
    show: () => true
  },
  {
    key: 'dimensions',
    label: t('Image Dimensions'),
    formatter: () => number.formatDimensions(props.photo?.width, props.photo?.height),
    show: () => true
  },
  {
    key: 'aspectRatio',
    label: t('Aspect Ratio'),
    formatter: () => aspectRatio.value,
    show: () => true
  },
  {
    key: 'created_at',
    label: t('Created Time'),
    formatter: (value: any) => value ? dayjs(value).format('YYYY-MM-DD HH:mm:ss') : t('Unknown'),
    show: () => !!props.photo?.created_at
  },
  {
    key: 'is_public',
    label: t('Visibility'),
    formatter: (value: any) => value ? t('Public') : t('Private'),
    show: () => props.photo?.is_public !== undefined
  }
])

// 实际显示的字段
const displayFields = computed(() => {
  const configFields = props.config?.fields
  const fields = configFields || defaultFields.value
  
  return fields.filter(field => {
    const shouldShow = field.show ? field.show(props.photo!) : true
    return shouldShow && props.photo
  })
})

// 关闭抽屉
function close() {
  emit('update:show', false)
}
</script>

<template>
  <!-- 桌面端抽屉 -->
  <div 
    v-if="!isMobile"
    class="photo-drawer-desktop"
    @click.stop
  >
    <div class="drawer-content">
      <div class="drawer-header">
        <h3 class="drawer-title">{{ drawerTitle }}</h3>
      </div>
      
      <div class="drawer-body">
        <!-- 基本信息 -->
        <div v-if="photo" class="info-section">
          <div 
            v-for="field in displayFields" 
            :key="field.key"
            class="info-item"
          >
            <span class="info-label">{{ field.label }}</span>
            <span class="info-value">
              {{ field.formatter ? field.formatter(photo[field.key as keyof PhotoItem]) : photo[field.key as keyof PhotoItem] }}
            </span>
          </div>
          
          <!-- 标签显示 -->
          <div v-if="photo.tags && photo.tags.length > 0" class="info-item">
            <span class="info-label">{{ t('Tags') }}</span>
            <div class="tags-container">
              <span
                v-for="tag in photo.tags"
                :key="tag.id"
                class="tag-badge"
              >
                {{ tag.name }}
              </span>
            </div>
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

  <!-- 移动端抽屉 -->
  <div
    v-if="isMobile"
    :class="['photo-drawer-mobile', { 'show': show }]"
    @click="close"
  >
    <div class="drawer-content" @click.stop>
      <div class="drawer-header">
        <h3 class="drawer-title">{{ drawerTitle }}</h3>
        <button class="close-button" @click="close">
          <span class="text-white text-lg">×</span>
        </button>
      </div>
      
      <div class="drawer-body">
        <!-- 基本信息 -->
        <div v-if="photo" class="info-section">
          <div 
            v-for="field in displayFields" 
            :key="field.key"
            class="info-item"
          >
            <span class="info-label">{{ field.label }}</span>
            <span class="info-value">
              {{ field.formatter ? field.formatter(photo[field.key as keyof PhotoItem]) : photo[field.key as keyof PhotoItem] }}
            </span>
          </div>
          
          <!-- 标签显示 -->
          <div v-if="photo.tags && photo.tags.length > 0" class="info-item">
            <span class="info-label">{{ t('Tags') }}</span>
            <div class="tags-container">
              <span
                v-for="tag in photo.tags"
                :key="tag.id"
                class="tag-badge"
              >
                {{ tag.name }}
              </span>
            </div>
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
.photo-drawer-desktop {
  width: 100%;
  height: 100%;
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
}

/* 移动端抽屉样式 */
.photo-drawer-mobile {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100vh;
  height: 100dvh; /* 动态视口高度 */
  background: rgba(0, 0, 0, 0.5);
  z-index: 1002;
  display: flex;
  align-items: flex-end;
  opacity: 0;
  visibility: hidden;
  transition: opacity 0.3s ease-in-out, visibility 0.3s ease-in-out;
}

.photo-drawer-mobile.show {
  opacity: 1;
  visibility: visible;
}

.photo-drawer-mobile .drawer-content {
  width: 100%;
  background: rgba(255, 255, 255, 0.15);
  border-radius: 16px 16px 0 0;
  transform: translateY(100%);
  transition: transform 0.3s ease-out, backdrop-filter 0.3s ease-out;
  min-height: 200px;
  max-height: 60vh;
  overflow: hidden;
  position: relative;
  padding-bottom: env(safe-area-inset-bottom);
}

.photo-drawer-mobile.show .drawer-content {
  transform: translateY(0);
  backdrop-filter: blur(15px);
  -webkit-backdrop-filter: blur(15px);
}

/* 抽屉内容 */
.drawer-content {
  display: flex;
  flex-direction: column;
  color: white;
}

.photo-drawer-desktop .drawer-content {
  height: 100%;
}

.photo-drawer-mobile .drawer-content {
  height: auto;
  min-height: 200px;
}

.drawer-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  flex-shrink: 0;
}

.drawer-title {
  font-size: 16px;
  font-weight: 600;
  margin: 0;
  color: white;
}

.close-button {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.1);
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background-color 0.2s;
}

.close-button:hover {
  background: rgba(255, 255, 255, 0.2);
}

.drawer-body {
  overflow-y: auto;
  padding: 16px 20px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.photo-drawer-desktop .drawer-body {
  flex: 1;
}

.photo-drawer-mobile .drawer-body {
  flex: 0 1 auto;
}

.info-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.info-label {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.7);
  font-weight: 500;
}

.info-value {
  font-size: 14px;
  color: white;
  word-break: break-all;
}

.tags-container {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.tag-badge {
  display: inline-flex;
  align-items: center;
  padding: 4px 8px;
  background: rgba(255, 255, 255, 0.2);
  color: white;
  font-size: 12px;
  font-weight: 500;
  border-radius: 12px;
  white-space: nowrap;
  transition: background-color 0.2s;
}

.tag-badge:hover {
  background: rgba(255, 255, 255, 0.3);
}

.custom-content {
  padding: 16px 0;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.empty-state {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 200px;
  color: rgba(255, 255, 255, 0.5);
}

.empty-text {
  font-size: 14px;
}

/* 移动端优化 */
@media (max-width: 768px) {
  .drawer-header {
    padding: 12px 16px;
  }
  
  .drawer-body {
    padding: 12px 16px;
    gap: 16px;
  }
  
  .custom-content {
    padding: 12px 0;
  }
}

/* 滚动条样式 */
.drawer-body::-webkit-scrollbar {
  width: 4px;
}

.drawer-body::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 2px;
}

.drawer-body::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.2);
  border-radius: 2px;
}

.drawer-body::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.3);
}
</style>