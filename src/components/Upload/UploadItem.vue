<template>
  <div class="mb-3 p-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800">
    <div class="flex items-center">
      <!-- 缩略图 -->
      <div class="w-16 h-16 mr-3 overflow-hidden rounded-md bg-gray-200 dark:bg-gray-700 flex items-center justify-center">
        <img 
          v-if="file.thumbnail" 
          :src="file.thumbnail" 
          :alt="file.file.name"
          class="w-full h-full object-cover"
        />
        <NIcon v-else class="text-gray-400" size="24">
          <image-outline />
        </NIcon>
      </div>

      <div class="flex-1 min-w-0">
        <div class="text-sm font-medium truncate">{{ file.file.name }}</div>
        <div class="text-xs text-gray-500">{{ numberUtils.fileSize(file.file.size) }}</div>

        <!-- 进度和状态 -->
        <div class="mt-1 h-6 flex items-center">
          <!-- 上传中状态 -->
          <div v-if="file.status === 'uploading'" class="w-full">
            <NProgress 
              :percentage="file.progress" 
              :status="file.progress === 100 ? 'success' : 'default'"
              :show-indicator="false"
              class="mr-2 flex-1"
            />
            <span class="text-xs text-gray-500">{{ file.progress }}%</span>
          </div>

          <!-- 错误状态 -->
          <div v-if="file.status === 'error'" class="text-xs text-red-500 truncate">
            {{ file.error }}
            <NButton 
              text 
              size="tiny" 
              type="primary" 
              class="ml-1" 
              @click="$emit('show-error-details', file.error || '')"
            >
              详情
            </NButton>
          </div>

          <!-- 成功状态 -->
          <div v-if="file.status === 'success'" class="flex items-center text-xs text-green-500">
            <NIcon size="14" class="mr-1"><checkmark-circle /></NIcon>
            上传成功
            <NButton 
              text 
              size="tiny" 
              type="primary" 
              class="ml-2" 
              @click="$emit('copy-url', file)"
            >
              复制链接
            </NButton>
            <NButton 
              text 
              size="tiny" 
              type="primary" 
              class="ml-1" 
              @click="$emit('show-embed-codes', file)"
            >
              获取代码
            </NButton>
          </div>

          <!-- 等待状态 -->
          <div v-if="file.status === 'pending'" class="text-xs text-gray-500">
            等待上传
          </div>
        </div>
      </div>

      <!-- 操作按钮 -->
      <div class="flex items-center space-x-1 ml-3">
        <!-- 编辑按钮 -->
        <NTooltip placement="top" trigger="hover">
          <template #trigger>
            <NButton 
              size="small" 
              quaternary 
              circle 
              :disabled="file.status === 'uploading'"
              @click="$emit('edit-image', index)"
            >
              <template #icon>
                <NIcon><create-outline /></NIcon>
              </template>
            </NButton>
          </template>
          编辑
        </NTooltip>

        <!-- 表单设置按钮 -->
        <NTooltip placement="top" trigger="hover">
          <template #trigger>
            <NButton 
              size="small" 
              quaternary 
              circle
              :disabled="file.status !== 'success'"
              @click="$emit('open-file-form', index)"
            >
              <template #icon>
                <NIcon><document-text-outline /></NIcon>
              </template>
            </NButton>
          </template>
          设置信息
        </NTooltip>

        <!-- 重试按钮 -->
        <NTooltip v-if="file.status === 'error'" placement="top" trigger="hover">
          <template #trigger>
            <NButton 
              size="small" 
              quaternary 
              circle
              @click="$emit('retry-upload', index)"
            >
              <template #icon>
                <NIcon><refresh-outline /></NIcon>
              </template>
            </NButton>
          </template>
          重试
        </NTooltip>

        <!-- 上传按钮 -->
        <NTooltip v-if="file.status === 'pending'" placement="top" trigger="hover">
          <template #trigger>
            <NButton 
              size="small" 
              quaternary 
              circle
              @click="$emit('upload-file', index)"
            >
              <template #icon>
                <NIcon><cloud-upload-outline /></NIcon>
              </template>
            </NButton>
          </template>
          上传
        </NTooltip>

        <!-- 取消按钮 -->
        <NTooltip v-if="file.status === 'uploading'" placement="top" trigger="hover">
          <template #trigger>
            <NButton 
              size="small" 
              quaternary 
              circle
              @click="$emit('cancel-upload', index)"
            >
              <template #icon>
                <NIcon><stop-outline /></NIcon>
              </template>
            </NButton>
          </template>
          取消
        </NTooltip>

        <!-- 删除按钮 -->
        <NTooltip placement="top" trigger="hover">
          <template #trigger>
            <NButton 
              size="small" 
              quaternary 
              circle
              :disabled="file.status === 'uploading'"
              @click="$emit('remove-file', index)"
            >
              <template #icon>
                <NIcon><trash-outline /></NIcon>
              </template>
            </NButton>
          </template>
          删除
        </NTooltip>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { 
  NButton, 
  NIcon, 
  NTooltip, 
  NProgress 
} from 'naive-ui'
import { 
  ImageOutline,
  CheckmarkCircle,
  CreateOutline,
  DocumentTextOutline,
  RefreshOutline,
  CloudUploadOutline,
  StopOutline,
  TrashOutline
} from '@vicons/ionicons5'
import type { UploadFile } from '@/stores/uploadQueue'
import numberUtils from '@/utils/number'

defineProps<{
  file: UploadFile
  index: number
}>()

defineEmits<{
  'show-error-details': [error: string]
  'copy-url': [file: UploadFile]
  'show-embed-codes': [file: UploadFile]
  'edit-image': [index: number]
  'open-file-form': [index: number]
  'retry-upload': [index: number]
  'upload-file': [index: number]
  'cancel-upload': [index: number]
  'remove-file': [index: number]
}>()
</script>