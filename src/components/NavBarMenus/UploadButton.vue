<template>
  <div>
    <ImageUploader
      ref="uploaderRef"
      v-bind="uploadOptions"
      @upload-success="handleUploadSuccess"
      @files-added="handleFilesAdded"
    />
    
    <NBadge :value="pendingCount > 0 ? pendingCount : undefined" :processing="isUploading">
      <NButton circle secondary strong @click="handleUploadClick" :title="i18n.t('Upload')">
        <template #icon>
          <NIcon :component="CloudUploadOutlineIcon" :size="22" />
        </template>
      </NButton>
    </NBadge>
  </div>
</template>

<script lang="ts">
import { createThrottledTask } from '@/utils/throttledTask'

// 上传成功后刷新用户信息和图片列表。单张上传成功后 300ms 刷新（与原来一致）；批量上传时节流合并，
// 两次刷新开始的间隔至少 3 秒，最后一张上传成功后一定会再刷新一次，刷新不会并发执行，超过 30 秒未完成时取消请求。
// 放在模块作用域，组件随路由切换重新挂载时仍共用同一个调度
const scheduleUploadRefresh = createThrottledTask(300, 3000)
</script>

<script lang="ts" setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { NButton, NIcon, useMessage, NBadge } from 'naive-ui'
import { CloudUploadOutline as CloudUploadOutlineIcon } from '@vicons/ionicons5'
import ImageUploader from '@/components/Upload/ImageUploader.vue'
import { useConfigStore } from '@/stores/config'
import { useUserStore } from '@/stores/user'
import { usePhotoStore } from '@/stores/photo'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import number from "@/utils/number";
import { apiBaseUrl } from "@/utils/api";
import eventBus, { EVENTS } from '@/utils/eventBus'
import { useUploadQueueStore } from '@/stores/uploadQueue'

const message = useMessage()
const configStore = useConfigStore()
const userStore = useUserStore()
const photoStore = usePhotoStore()
const uploadQueueStore = useUploadQueueStore()
const route = useRoute()
const i18n = useI18n()

const uploaderRef = ref<any>(null)
// 直接根据上传队列计算，不需要定时轮询
const pendingCount = computed(() => uploadQueueStore.fileQueue.filter(file => file.status === 'pending').length)
const isUploading = computed(() => uploadQueueStore.isUploading())

const uploadOptions = computed(() => {
  const formData = {
    storage_id: (configStore.group?.storages || []).length > 0 ? configStore.group?.storages[0].id : undefined,
    'tags[]': [],
    is_public: false,
  }
  
  const headers: Record<string, string> = {}
  const token = userStore.token
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }
  
  const tip = i18n.t('You can currently upload up to {max} images, allowing {limit} uploads at a time. The site has hosted {count} images.', {
    max: (number.fileSize((configStore.group?.group.options.max_upload_size || 0) * 1024)).toString(),
    limit: (configStore.group?.group.options.limit_concurrent_upload || 3).toString(),
    count: (configStore.configs?.app.photo_count || 0).toString(),
  })
  
  return {
    endpoint: `${apiBaseUrl}/upload`,
    maxFileSize: (configStore.group?.group.options.max_upload_size || 0) * 1024,
    concurrency: configStore.group?.group.options.limit_concurrent_upload || 3,
    allowedFileTypes: [
      '.jpg', '.jpeg', '.webp', '.avif', '.bmp', '.gif', '.png',
      '.tif', '.tiff', '.jp2', '.j2k', '.jpf', '.jpm',
      '.jpg2', '.j2c', '.jpc', '.jpx', '.heic', '.heif'
    ],
    formData,
    headers,
    tip
  }
})

onMounted(() => {
  eventBus.on(EVENTS.TRIGGER_UPLOAD_BUTTON, handleUploadClick)
  eventBus.on(EVENTS.OPEN_UPLOAD_QUEUE, openUploadQueue)
})

onUnmounted(() => {
  eventBus.off(EVENTS.TRIGGER_UPLOAD_BUTTON, handleUploadClick)
  eventBus.off(EVENTS.OPEN_UPLOAD_QUEUE, openUploadQueue)
})

function handleUploadClick() {
  if (!configStore.configs?.app.guest_upload && !userStore.isLoggedIn) {
    message.error(i18n.t('Please login before uploading images'))
    return
  }
  
  const uploadButtonAction = userStore.profile?.options?.upload_button_action || 'select_files'
  
  if (uploadButtonAction === 'open_queue') {
    uploaderRef.value?.showUploadQueue()
  } else {
    uploaderRef.value?.selectFiles()
  }
}

function handleUploadSuccess() {
  scheduleUploadRefresh(async (signal) => {
    if (userStore.isLoggedIn) {
      await userStore.fetchUserProfile({ signal })
    }

    // 超时被取消时不再继续刷新
    if (signal.aborted) {
      return
    }

    if (route.path.includes('/user/photo') && userStore.isLoggedIn) {
      const currentQueries = { ...photoStore.queries }
      // 静默刷新：保留当前列表，新数据返回后再整体替换；被取消或失败时保持原列表
      await photoStore.refreshPhotos(currentQueries, { signal })
    }
  })
}

// 队列中加入了新的待上传文件，开启了选择后自动上传时开始上传
function handleFilesAdded() {
  if (userStore.profile?.options?.auto_upload_after_select) {
    uploaderRef.value?.autoUpload()
  }
}

function openUploadQueue() {
  if (uploaderRef.value) {
    uploaderRef.value.showUploadQueue()
  }
}

defineExpose({
  selectFiles: () => uploaderRef.value?.selectFiles(),
  showUploadQueue: openUploadQueue,
  handleUploadClick,
  uploaderRef
})
</script> 