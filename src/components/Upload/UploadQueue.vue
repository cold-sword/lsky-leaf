<template>
  <NDrawer
    v-model:show="showDrawer"
    :width="queueWidth"
    :height="deviceStore.isMobile ? '80%' : ''"
    :placement="deviceStore.isMobile ? 'bottom' : 'right'"
    :mask-closable="false"
    class="upload-queue-drawer"
  >
    <NDrawerContent :title="$t('Upload Queue')" closable :native-scrollbar="false" class="overflow-hidden">
      <!-- 批量操作按钮 -->
      <UploadActions
        :has-files="hasFiles"
        :is-uploading="isUploading"
        :has-uploaded-files="hasUploadedFiles"
        @select-files="$emit('select-files')"
        @toggle-remote-download="$emit('toggle-remote-download')"
        @upload-all="$emit('upload-all')"
        @remove-all="$emit('remove-all')"
        @cancel-all-uploads="$emit('cancel-all-uploads')"
        @show-embed-form="$emit('show-embed-form')"
        @open-global-form="$emit('open-global-form')"
      />

      <!-- 远程下载 -->
      <RemoteDownload
        :show="showRemoteDownload"
        :is-downloading="isDownloading"
        :download-status="downloadStatus"
        @start-download="$emit('start-download', $event)"
        @cancel-download="$emit('cancel-download')"
      />

      <!-- 提示信息 -->
      <div v-if="tip" class="mb-4 text-sm text-gray-500">
        {{ tip }}
      </div>

      <!-- 文件列表容器 -->
      <div class="files-container" :style="filesContainerStyle">
        <NScrollbar>
          <div v-if="!hasFiles" class="py-4 text-center text-gray-500">
            {{ $t('No files selected') }}
          </div>
          
          <UploadItem
            v-for="(file, index) in fileQueue"
            :key="file.id"
            :file="file"
            :index="index"
            @show-error-details="$emit('show-error-details', $event)"
            @copy-url="$emit('copy-url', $event)"
            @show-embed-codes="$emit('show-embed-codes', $event)"
            @edit-image="$emit('edit-image', $event)"
            @open-file-form="$emit('open-file-form', $event)"
            @retry-upload="$emit('retry-upload', $event)"
            @upload-file="$emit('upload-file', $event)"
            @cancel-upload="$emit('cancel-upload', $event)"
            @remove-file="$emit('remove-file', $event)"
          />
        </NScrollbar>
      </div>

      <!-- 底部统计信息 -->
      <div class="mt-4 p-3 bg-gray-50 dark:bg-gray-900 rounded-lg text-sm">
        <div class="flex justify-between items-center">
          <div>
            文件总数: {{ fileQueue.length }} | 
            上传中: {{ uploadingCount }} | 
            已完成: {{ fileQueue.filter(f => f.status === 'success').length }}
          </div>
          <div v-if="isUploading" class="flex items-center">
            <NProgress 
              :percentage="overallProgress" 
              :show-indicator="false"
              class="w-20 mr-2"
            />
            <span>{{ overallProgress }}%</span>
          </div>
        </div>
      </div>
    </NDrawerContent>
  </NDrawer>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { NDrawer, NDrawerContent, NScrollbar, NProgress } from 'naive-ui'
import { useDeviceStore } from '@/stores/device'
import UploadActions from './UploadActions.vue'
import RemoteDownload from './RemoteDownload.vue'
import UploadItem from './UploadItem.vue'
import type { UploadFile } from '@/stores/uploadQueue'
import type { DownloadStatus } from './RemoteDownload.vue'

const deviceStore = useDeviceStore()

const props = defineProps<{
  show: boolean
  tip?: string
  fileQueue: UploadFile[]
  hasFiles: boolean
  isUploading: boolean
  hasUploadedFiles: boolean
  uploadingCount: number
  overallProgress: number
  showRemoteDownload: boolean
  isDownloading: boolean
  downloadStatus: DownloadStatus[]
}>()

const emit = defineEmits<{
  'update:show': [value: boolean]
  'select-files': []
  'toggle-remote-download': []
  'upload-all': []
  'remove-all': []
  'cancel-all-uploads': []
  'show-embed-form': []
  'open-global-form': []
  'start-download': [urls: string]
  'cancel-download': []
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

const showDrawer = computed({
  get: () => props.show,
  set: (value) => emit('update:show', value)
})

const queueWidth = computed(() => deviceStore.isMobile ? '100%' : '450px')

const filesContainerStyle = computed(() => {
  const baseHeight = deviceStore.isMobile ? '80vh' : '100vh'
  const baseOffset = deviceStore.isMobile ? 160 : 190
  const remoteDownloadOffset = props.showRemoteDownload ? (deviceStore.isMobile ? 120 : 160) : 0
  const totalOffset = baseOffset + remoteDownloadOffset
  
  return {
    height: deviceStore.isMobile 
      ? `calc(${baseHeight} - ${totalOffset}px)` 
      : `calc(${baseHeight} - ${totalOffset}px)`
  }
})
</script>