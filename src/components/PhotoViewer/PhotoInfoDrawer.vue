<script lang="ts" setup>
import { computed, ref, onMounted, onUnmounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { NDrawer, NDrawerContent, NDescriptions, NDescriptionsItem, NTag, NAvatar } from 'naive-ui'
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

// 模拟 EXIF 数据
const mockExifData = computed(() => {
  if (!props.photo) return {}
  
  return {
    '设备制造商': 'Canon',
    '设备型号': 'Canon EOS R5',
    '拍摄时间': props.photo.created_at ? dayjs(props.photo.created_at).format('YYYY-MM-DD HH:mm:ss') : '2024-01-15 14:30:25',
    '光圈': 'f/2.8',
    '快门速度': '1/200s',
    'ISO': '400',
    '焦距': '85mm',
    '闪光灯': '未使用',
    '白平衡': '自动',
    '测光模式': '多点测光',
    '色彩空间': 'sRGB',
    '方向': '水平 (正常)',
    'GPS位置': '北京市朝阳区'
  }
})

// 关闭抽屉
function close() {
  emit('update:show', false)
}
</script>

<template>
  <!-- 桌面端抽屉 - 无遮罩，挤压布局 -->
  <NDrawer
    v-if="!isMobile"
    :show="show"
    :width="320"
    placement="right"
    :close-on-esc="false"
    :mask-closable="false"
    :auto-focus="false"
    :show-mask="false"
    class="photo-info-drawer-desktop"
    @update:show="emit('update:show', $event)"
  >
    <NDrawerContent 
      :title="t('Photo Viewer Info')" 
      :native-scrollbar="false"
      closable
      @close="close"
    >
      <div class="photo-info-content">
        <!-- 图片预览 -->
        <div v-if="photo" class="photo-preview">
          <img
            :src="photo.src"
            :alt="photo.name || 'Photo'"
            class="preview-image"
            loading="lazy"
          />
        </div>
        
        <!-- 基本信息 -->
        <NDescriptions 
          v-if="photo"
          bordered
          :column="1" 
          size="small"
          class="photo-details"
        >
          <NDescriptionsItem :label="t('Filename')">
            <span class="break-all">{{ photo.name || t('Unnamed') }}</span>
          </NDescriptionsItem>
          
          <NDescriptionsItem :label="t('Format')">
            <NTag size="small" :bordered="false">
              {{ (photo.extension || 'unknown').toUpperCase() }}
            </NTag>
          </NDescriptionsItem>
          
          <NDescriptionsItem :label="t('File Size')">
            {{ number.fileSize((photo.size || 0) * 1024) }}
          </NDescriptionsItem>
          
          <NDescriptionsItem :label="t('Image Dimensions')">
            <template v-if="photo.width && photo.height">
              {{ photo.width }} × {{ photo.height }} {{ t('pixels') }}
            </template>
            <template v-else>
              {{ t('Unknown') }}
            </template>
          </NDescriptionsItem>
          
          <NDescriptionsItem :label="t('Aspect Ratio')">
            {{ aspectRatio }}
          </NDescriptionsItem>
          
          <NDescriptionsItem v-if="photo.created_at" :label="t('Created Time')">
            {{ dayjs(photo.created_at).format('YYYY-MM-DD HH:mm:ss') }}
          </NDescriptionsItem>
          
          <!-- 如果有用户信息 -->
          <NDescriptionsItem v-if="photo.user" :label="t('Uploader')">
            <div class="user-info">
              <NAvatar
                v-if="photo.user.avatar_url"
                :src="photo.user.avatar_url"
                :size="24"
                round
                class="user-avatar"
              />
              <span class="user-name">{{ photo.user.name || photo.user.username }}</span>
            </div>
          </NDescriptionsItem>
          
          <!-- 如果有标签 -->
          <NDescriptionsItem v-if="photo.tags && photo.tags.length > 0" :label="t('Tags')">
            <div class="tags-container">
              <NTag
                v-for="tag in photo.tags"
                :key="tag.id"
                size="small"
                :bordered="false"
                class="tag-item"
              >
                {{ tag.name }}
              </NTag>
            </div>
          </NDescriptionsItem>
          
          <!-- 如果有描述 -->
          <NDescriptionsItem v-if="photo.description" :label="t('Description')">
            <div class="description">
              {{ photo.description }}
            </div>
          </NDescriptionsItem>
          
          <!-- 如果是公开图片 -->
          <NDescriptionsItem v-if="photo.is_public !== undefined" :label="t('Visibility')">
            <NTag 
              :type="photo.is_public ? 'success' : 'warning'"
              size="small"
              :bordered="false"
            >
              {{ photo.is_public ? t('Public') : t('Private') }}
            </NTag>
          </NDescriptionsItem>
        </NDescriptions>
        
        <!-- 扩展内容插槽 -->
        <div v-if="$slots.default" class="custom-content">
          <slot />
        </div>
        
        <!-- EXIF 信息 -->
        <div class="exif-section">
          <h4 class="section-title">EXIF 信息</h4>
          <NDescriptions 
            bordered 
            :column="1" 
            size="small"
          >
            <NDescriptionsItem
              v-for="[key, value] in Object.entries(mockExifData)"
              :key="key"
              :label="key"
            >
              {{ value }}
            </NDescriptionsItem>
          </NDescriptions>
        </div>
        
        <!-- 空状态 -->
        <div v-if="!photo" class="empty-state">
          <div class="empty-text">{{ t('No photo selected') }}</div>
        </div>
      </div>
    </NDrawerContent>
  </NDrawer>

  <!-- 移动端抽屉 - 底部弹出，有遮罩 -->
  <NDrawer
    v-else
    :show="show"
    :height="'60vh'"
    placement="bottom"
    :close-on-esc="false"
    :mask-closable="true"
    :auto-focus="false"
    class="photo-info-drawer-mobile"
    @update:show="emit('update:show', $event)"
  >
    <NDrawerContent 
      :title="t('Photo Viewer Info')" 
      :native-scrollbar="false"
      closable
      @close="close"
    >
      <div class="photo-info-content mobile">
        <!-- 移动端简化显示 -->
        <!-- 基本信息 -->
        <NDescriptions 
          v-if="photo"
          bordered
          :column="1" 
          size="small"
          class="photo-details"
        >
          <NDescriptionsItem :label="t('Filename')">
            <span class="break-all">{{ photo.name || t('Unnamed') }}</span>
          </NDescriptionsItem>
          
          <NDescriptionsItem :label="t('Format/Dimensions')">
            {{ (photo.extension || 'unknown').toUpperCase() }} • 
            {{ photo.width || 0 }} × {{ photo.height || 0 }}
          </NDescriptionsItem>
          
          <NDescriptionsItem :label="t('File Size')">
            {{ number.fileSize((photo.size || 0) * 1024) }}
          </NDescriptionsItem>
          
          <NDescriptionsItem v-if="photo.user" :label="t('Uploader')">
            <div class="user-info">
              <NAvatar
                v-if="photo.user.avatar_url"
                :src="photo.user.avatar_url"
                :size="20"
                round
              />
              <span class="user-name text-sm">{{ photo.user.name || photo.user.username }}</span>
            </div>
          </NDescriptionsItem>
          
          <!-- 如果有标签 -->
          <NDescriptionsItem v-if="photo.tags && photo.tags.length > 0" :label="t('Tags')">
            <div class="tags-container">
              <NTag
                v-for="tag in photo.tags.slice(0, 3)"
                :key="tag.id"
                size="small"
                :bordered="false"
                class="tag-item"
              >
                {{ tag.name }}
              </NTag>
              <span v-if="photo.tags.length > 3" class="text-xs opacity-70">+{{ photo.tags.length - 3 }}</span>
            </div>
          </NDescriptionsItem>
        </NDescriptions>
        
        <!-- 扩展内容插槽 -->
        <div v-if="$slots.default" class="custom-content">
          <slot />
        </div>
        
        <!-- 空状态 -->
        <div v-if="!photo" class="empty-state">
          <div class="empty-text">{{ t('No photo selected') }}</div>
        </div>
      </div>
    </NDrawerContent>
  </NDrawer>
</template>

<style scoped>
.photo-info-drawer-desktop {
  --n-drawer-body-padding: 0;
}

.photo-info-drawer-mobile {
  --n-drawer-body-padding: 0;
}

.photo-info-content {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.photo-info-content.mobile {
  padding: 12px;
  gap: 12px;
}

.photo-preview {
  width: 100%;
  border-radius: 8px;
  overflow: hidden;
  aspect-ratio: 16/9;
  display: flex;
  align-items: center;
  justify-content: center;
  @apply bg-gray-100 dark:bg-gray-800;
}

.preview-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.photo-details {
  --n-th-padding: 8px 12px;
  --n-td-padding: 8px 12px;
}

.break-all {
  word-break: break-all;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 8px;
}

.user-name {
  font-size: 13px;
  @apply text-gray-700 dark:text-gray-300;
}

.tags-container {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.tag-item {
  margin: 0;
}

.description {
  font-size: 13px;
  line-height: 1.5;
  @apply text-gray-600 dark:text-gray-400;
  white-space: pre-wrap;
  word-break: break-word;
}

.custom-content {
  padding: 16px 0;
  @apply border-t border-gray-200 dark:border-gray-700;
}

.exif-section {
  @apply border-t border-gray-200 dark:border-gray-700;
  padding-top: 16px;
}

.section-title {
  font-size: 14px;
  font-weight: 600;
  @apply text-gray-900 dark:text-gray-100;
  margin: 0 0 12px 0;
}

.empty-state {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 200px;
  @apply text-gray-400 dark:text-gray-500;
}

.empty-text {
  font-size: 14px;
}

/* 移动端优化 */
@media (max-width: 768px) {
  .photo-preview {
    aspect-ratio: 4/3;
  }
  
  .section-title {
    font-size: 13px;
  }
  
  .custom-content {
    padding: 12px 0;
  }
}
</style>