<template>
  <div class="file-item mb-4 p-3 rounded-lg bg-gray-50 dark:bg-gray-800">
    <div class="flex items-center">
      <!-- 缩略图 -->
      <div class="w-16 h-16 mr-3 overflow-hidden rounded-md bg-gray-200 dark:bg-gray-700 flex items-center justify-center">
        <img
          v-if="file.thumbnail"
          :src="file.thumbnail"
          :alt="file.file.name"
          class="w-full h-full object-cover"
        />
        <NIcon v-else size="24" class="text-gray-400">
          <image-outline />
        </NIcon>
      </div>

      <!-- 文件信息 -->
      <div class="flex-1 min-w-0">
        <div class="text-sm font-medium truncate">{{ file.file.name }}</div>
        <div class="text-xs text-gray-500">{{ numberUtils.fileSize(file.file.size) }}</div>

        <!-- 统一高度的状态区域 -->
        <div class="mt-1 h-6 flex items-center">
          <!-- 上传进度 -->
          <div v-if="file.status === 'uploading'" class="w-full">
            <NProgress
              :percentage="file.progress"
              :show-indicator="false"
              :height="4"
              processing
            />
          </div>

          <!-- 状态提示 -->
          <div v-if="file.status === 'error'" class="text-xs text-red-500 truncate">
            <!-- 短错误信息用tooltip显示 -->
            <NTooltip
              v-if="file.error && file.error.length <= 100"
              trigger="hover"
              placement="top"
              style="max-width: 300px;"
            >
              <template #trigger>
                <span class="cursor-help">{{ file.error }}</span>
              </template>
              <div class="tooltip-content">{{ file.error }}</div>
            </NTooltip>

            <!-- 长错误信息用modal显示 -->
            <span
              v-else-if="file.error"
              class="cursor-pointer underline"
              @click="emit('show-error', file.error)"
            >
              {{ file.error.substring(0, 50) + '...' }}
            </span>

            <span v-else>{{ $t('Upload Failed') }}</span>
          </div>
          <div v-if="file.status === 'success'" class="text-xs text-green-500 flex items-center">
            {{ $t('Upload Successful') }}
          </div>
          <div v-if="file.status === 'pending'" class="text-xs text-gray-500 flex items-center">
            <NIcon size="14" class="mr-1"><time-outline /></NIcon>
            {{ $t('Waiting for upload') }}
          </div>
        </div>
      </div>
    </div>

   <div class="flex justify-between mt-2">
     <div>
       <!-- 添加复制链接和嵌入代码的按钮 -->
       <div v-if="file.status === 'success'" class="flex space-x-1">
         <NButton
           quaternary
           circle
           size="small"
           :title="$t('Copy URL')"
           @click.stop="emit('copy-url', file)"
         >
           <template #icon><NIcon><copy-outline /></NIcon></template>
         </NButton>
         <NButton
           quaternary
           circle
           size="small"
           :title="$t('Embed Codes')"
           @click.stop="emit('embed-codes', file)"
         >
           <template #icon><NIcon><code-outline /></NIcon></template>
         </NButton>
       </div>
     </div>
     <!-- 操作按钮 -->
     <div class="flex space-x-1">
       <NButton
         quaternary
         circle
         size="small"
         :title="$t('Edit')"
         :disabled="file.status === 'uploading'"
         @click="emit('edit', file)"
       >
         <template #icon><NIcon><edit-outline /></NIcon></template>
       </NButton>
       <NButton
         quaternary
         circle
         size="small"
         :title="$t('Settings')"
         :disabled="file.status === 'uploading' || (file.status === 'success' && !userStore.isLoggedIn)"
         @click="emit('settings', file)"
       >
         <template #icon><NIcon><settings-outline /></NIcon></template>
       </NButton>
       <NButton
         quaternary
         circle
         size="small"
         :title="$t('Upload')"
         :disabled="file.status === 'uploading' || file.status === 'success'"
         @click="file.status === 'error' ? emit('retry', file) : emit('upload', file)"
       >
         <template #icon><NIcon><cloud-upload-outline /></NIcon></template>
       </NButton>
       <NButton
         quaternary
         circle
         size="small"
         :title="$t('Cancel')"
         :disabled="file.status !== 'uploading'"
         @click="emit('cancel', file)"
       >
         <template #icon><NIcon><close-circle-outline /></NIcon></template>
       </NButton>
       <NButton
         quaternary
         circle
         size="small"
         :title="$t('Delete')"
         :disabled="file.status === 'uploading'"
         @click="emit('remove', file)"
       >
         <template #icon><NIcon><trash-outline /></NIcon></template>
       </NButton>
     </div>
   </div>

  </div>
</template>

<script lang="ts" setup>
/**
 * 上传队列中的单个文件
 * 拆分为独立组件，单个文件的上传进度变化时只重新渲染该项，不会重新渲染整个队列
 */
import { NButton, NIcon, NProgress, NTooltip } from 'naive-ui'
import {
  ImageOutline,
  CloseCircleOutline,
  TrashOutline,
  CloudUploadOutline,
  PencilOutline as EditOutline,
  TimeOutline,
  SettingsOutline,
  CopyOutline,
  CodeOutline
} from '@vicons/ionicons5'
import { useUserStore } from '@/stores/user'
import type { UploadFile } from '@/stores/uploadQueue'
import numberUtils from '@/utils/number'

defineProps<{
  file: UploadFile
}>()

const emit = defineEmits<{
  'edit': [file: UploadFile]
  'settings': [file: UploadFile]
  'upload': [file: UploadFile]
  'retry': [file: UploadFile]
  'cancel': [file: UploadFile]
  'remove': [file: UploadFile]
  'copy-url': [file: UploadFile]
  'embed-codes': [file: UploadFile]
  'show-error': [error: string]
}>()

const userStore = useUserStore()
</script>

<style scoped>
/* 添加错误提示 tooltip 相关样式 */
:deep(.tooltip-content) {
  white-space: pre-wrap;
  word-break: break-all;
  font-size: 12px;
  line-height: 1.5;
  text-align: left;
}
</style>
