<template>
  <div v-if="show" class="mb-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
    <div class="mb-3">
      <NInput
        v-model:value="urls"
        type="textarea"
        :placeholder="$t('Remote Download Placeholder')"
        :rows="3"
        :disabled="isDownloading"
      />
    </div>
    
    <div class="flex space-x-2">
      <NButton 
        type="primary" 
        size="small"
        :loading="isDownloading"
        :disabled="!urls.trim()"
        @click="$emit('start-download', urls)"
      >
        {{ $t('Start Download') }}
      </NButton>
      <NButton 
        size="small"
        :disabled="!isDownloading"
        @click="$emit('cancel-download')"
      >
        {{ $t('Cancel') }}
      </NButton>
    </div>
    
    <div v-if="downloadStatus.length > 0" class="mt-3">
      <div class="text-xs text-gray-600 dark:text-gray-400 mb-2">{{ $t('Download Status') }}:</div>
      <div class="mt-2 space-y-1">
        <div v-for="(status, index) in downloadStatus" :key="index" class="text-xs">
          <span :class="getStatusColor(status.status)">{{ getStatusText(status.status) }}</span> - 
          <span class="truncate">{{ status.url }}</span>
          <span v-if="status.error" class="text-red-500 ml-2">({{ status.error }})</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, watch } from 'vue'
import { NButton, NInput } from 'naive-ui'

export interface DownloadStatus {
  url: string
  status: 'pending' | 'downloading' | 'success' | 'error'
  error?: string
}

const props = defineProps<{
  show: boolean
  isDownloading: boolean
  downloadStatus: DownloadStatus[]
}>()

const emit = defineEmits<{
  'start-download': [urls: string]
  'cancel-download': []
}>()

const urls = ref('')

watch(() => props.show, (newShow) => {
  if (!newShow) {
    urls.value = ''
  }
})

function getStatusText(status: string): string {
  switch (status) {
    case 'pending': return '等待中'
    case 'downloading': return '下载中'
    case 'success': return '成功'
    case 'error': return '失败'
    default: return status
  }
}

function getStatusColor(status: string): string {
  switch (status) {
    case 'pending': return 'text-gray-500'
    case 'downloading': return 'text-blue-500'
    case 'success': return 'text-green-500'
    case 'error': return 'text-red-500'
    default: return 'text-gray-500'
  }
}
</script>