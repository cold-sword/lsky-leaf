<template>
  <div class="image-uploader">
    <!-- 上传触发器 -->
    <input
      ref="fileInputRef"
      type="file"
      multiple
      accept="image/*"
      class="hidden"
      @change="handleFileSelect"
    />

    <!-- 队列浮窗 -->
    <NDrawer
      v-model:show="showQueue"
      :width="queueWidth"
      :height="deviceStore.isMobile ? '80%' : ''"
      :placement="deviceStore.isMobile ? 'bottom' : 'right'"
      :mask-closable="false"
      class="upload-queue-drawer"
    >
      <NDrawerContent closable :native-scrollbar="false" class="overflow-hidden">
        <template #header>
          <div class="uq-head">
            <LeafMark class="text-[22px]"/>
            <span>{{ $t('Upload Queue') }}</span>
            <span v-if="hasFiles" class="uq-count">{{ successCount }}/{{ fileQueue.length }}</span>
            <span v-if="isUploading" class="uq-head-progress" :title="`${overallProgress}%`"><i :style="{width: `${overallProgress}%`}"></i></span>
          </div>
        </template>
        <!-- 批量操作按钮 -->
        <div class="uq-toolbar">
          <div class="flex flex-wrap gap-2">
            <NTooltip placement="bottom" trigger="hover">
              <template #trigger>
                <NButton 
                  secondary
                  size="small" 
                  @click="selectFiles"
                >
                  <template #icon>
                    <NIcon><folder-outline /></NIcon>
                  </template>
                </NButton>
              </template>
              {{ $t('Select') }}
            </NTooltip>
            
            <NTooltip placement="bottom" trigger="hover">
              <template #trigger>
                <NButton 
                  secondary
                  size="small" 
                  @click="showRemoteDownload = !showRemoteDownload"
                >
                  <template #icon>
                    <NIcon><download-outline /></NIcon>
                  </template>
                </NButton>
              </template>
              {{ $t('Remote Download') }}
            </NTooltip>
            
            <NTooltip placement="bottom" trigger="hover">
              <template #trigger>
                <NButton 
                  type="primary" 
                  size="small" 
                  :disabled="!hasFiles || isUploading" 
                  class="uq-go"
                  @click="uploadAll"
                >
                  <template #icon>
                    <NIcon><cloud-upload-outline /></NIcon>
                  </template>
                  {{ $t('All Upload') }}
                </NButton>
              </template>
              {{ $t('All Upload') }}
            </NTooltip>
            
            <NTooltip placement="bottom" trigger="hover">
              <template #trigger>
                <NButton 
                  type="error"
                  secondary
                  size="small" 
                  :disabled="!hasFiles" 
                  @click="removeAll"
                >
                  <template #icon>
                    <NIcon><trash-outline /></NIcon>
                  </template>
                </NButton>
              </template>
              {{ $t('All Delete') }}
            </NTooltip>
            
            <NTooltip placement="bottom" trigger="hover">
              <template #trigger>
                <NButton 
                  type="warning"
                  secondary
                  size="small" 
                  :disabled="!isUploading" 
                  @click="cancelAllUploads"
                >
                  <template #icon>
                    <NIcon><close-circle-outline /></NIcon>
                  </template>
                </NButton>
              </template>
              {{ $t('All Cancel') }}
            </NTooltip>
            
            <NButtonGroup v-if="hasUploadedFiles" size="small">
              <NTooltip placement="bottom" trigger="hover">
                <template #trigger>
                  <NButton
                    type="primary"
                    secondary
                    @click="copyAllInFormat(copyFormat)"
                  >
                    <template #icon>
                      <NIcon><copy-outline /></NIcon>
                    </template>
                  </NButton>
                </template>
                {{ $t('Copy All Links') }} ({{ copyFormatLabel }})
              </NTooltip>
              <NDropdown
                :options="copyFormatOptions"
                @select="handleCopyFormatSelect"
                placement="bottom-end"
              >
                <NButton type="primary" secondary>
                  <template #icon>
                    <NIcon size="14"><chevron-down-outline /></NIcon>
                  </template>
                </NButton>
              </NDropdown>
            </NButtonGroup>
          </div>
          <div>
            <NTooltip placement="bottom" trigger="hover">
              <template #trigger>
                <NButton 
                  secondary
                  size="small" 
                  @click="openGlobalForm"
                >
                  <template #icon>
                    <NIcon><settings-outline /></NIcon>
                  </template>
                </NButton>
              </template>
              {{ $t('Global Settings') }}
            </NTooltip>
          </div>
        </div>

        <!-- 远程下载区域 -->
        <div v-if="showRemoteDownload" class="uq-panel mb-4">
          <div class="mb-3">
            <NText class="text-sm font-medium">{{ $t('Remote Download') }}</NText>
          </div>
          <NInput
            v-model:value="remoteUrls"
            type="textarea"
            :placeholder="$t('Please enter image URLs, one per line')"
            :autosize="{ minRows: 3, maxRows: 8 }"
            class="mb-3"
          />
          <div class="flex space-x-2">
            <NButton 
              type="primary" 
              size="small" 
              :loading="isDownloading"
              :disabled="!remoteUrls.trim()"
              @click="startRemoteDownload"
            >
              {{ $t('Start Download') }}
            </NButton>
            <NButton 
              type="default" 
              size="small" 
              @click="showRemoteDownload = false"
            >
              {{ $t('Collapse') }}
            </NButton>
          </div>
          <div v-if="downloadStatus.length > 0" class="mt-3">
            <NText class="text-sm text-gray-600">{{ $t('Download Progress') }}:</NText>
            <div class="mt-2 space-y-1">
              <div v-for="(status, index) in downloadStatus" :key="index" class="text-xs">
                <span :class="getStatusColor(status.status)">{{ status.url }}</span>
                <span class="ml-2 text-gray-500">{{ getStatusText(status.status) }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 上传限制提示 -->
        <div v-if="props.tip" class="uq-tip mb-4">
          {{ props.tip }}
        </div>

        <!-- 文件列表容器 -->
        <div class="files-container" :style="filesContainerStyle">
          <!-- PC和移动端统一使用滚动条组件 -->
          <NScrollbar>
            <button v-if="!hasFiles" type="button" class="uq-empty" @click="selectFiles">
              <span class="uq-empty-icon"><NIcon size="26"><cloud-upload-outline /></NIcon></span>
              <span class="text-sm font-medium text-gray-700 dark:text-gray-200">{{ $t('No files, please select files to upload') }}</span>
              <span class="text-xs text-gray-500 dark:text-gray-400">点击选择，也可以直接粘贴或拖拽图片到页面</span>
            </button>
            <UploadQueueItem
              v-for="file in fileQueue"
              :key="file.id"
              :file="file"
              @edit="editImage"
              @settings="openFileForm"
              @upload="uploadFile"
              @retry="retryUpload"
              @cancel="cancelUpload"
              @remove="removeFile"
              @copy-url="copyImageUrl"
              @embed-codes="showEmbedCodes"
              @show-error="showErrorDetails"
            />
                      </NScrollbar>
          </div>
      </NDrawerContent>
    </NDrawer>

    <!-- 悬浮队列按钮 - 使用Teleport将其移动到body下，确保最高层级 -->
    <Teleport to="body">
      <div
        v-if="hasFiles && !showQueue"
        class="floating-queue-button"
        :class="{ 'is-uploading': isUploading }"
        role="button"
        :aria-label="$t('Upload Queue')"
        @mousedown.stop.prevent="openFloatingQueue"
        @click.stop.prevent="openFloatingQueue"
      >
        <span class="fq-icon">
          <svg class="fq-ring-svg" viewBox="0 0 44 44" aria-hidden="true">
            <circle cx="22" cy="22" r="20" class="fq-ring-bg"/>
            <circle cx="22" cy="22" r="20" class="fq-ring" :style="{strokeDashoffset: String(125.66 * (1 - (isUploading ? overallProgress : successCount / Math.max(1, fileQueue.length) * 100) / 100))}"/>
          </svg>
          <NIcon size="20"><cloud-upload-outline /></NIcon>
        </span>
        <span class="fq-text">
          <b>{{ isUploading ? `${$t('Uploading')} ${overallProgress}%` : $t('Upload Queue') }}</b>
          <small>{{ successCount }}/{{ fileQueue.length }}</small>
        </span>
      </div>
    </Teleport>

    <!-- 图片编辑组件（异步加载） -->
    <component
      :is="imageEditorComponent"
      v-if="imageEditorComponent"
      v-model:visible="showEditor"
      :image-src="currentEditingFile?.objectUrl || ''" 
      @cancel="cancelEdit" 
      @confirm="handleEditorConfirm"
    />

    <!-- 全局设置模态框 -->
    <NModal
      v-model:show="globalFormVisible"
      preset="card"
      style="width: 90%; max-width: 600px;"
      :title="$t('Upload Global Settings')"
      :mask-closable="false"
    >
      <NForm
        ref="formRef"
        :model="globalForm"
        label-placement="left"
        label-width="auto"
        require-mark-placement="right-hanging"
      >
        <NFormItem :label="$t('Storage Location')" path="storage_id">
          <NSelect
            v-model:value="globalForm.storage_id"
            :options="storages"
            :placeholder="$t('Please select storage location')"
            label-field="name"
            value-field="id"
            filterable
          />
        </NFormItem>
        <NFormItem :label="$t('Album')" path="album_id" v-if="userStore.isLoggedIn">
          <NSelect
            v-model:value="globalForm.album_id"
            :options="albums"
            :placeholder="$t('Please select album')"
            label-field="name"
            value-field="id"
            filterable
            clearable
          />
        </NFormItem>
        <NFormItem :label="$t('Expiration Time')" path="expired_at">
          <NDatePicker
            v-model:formatted-value="globalForm.expired_at"
            type="datetime"
            :placeholder="$t('Select expiration time')"
            :is-date-disabled="(timestamp: number) => timestamp < Date.now()"
            value-format="yyyy-MM-dd HH:mm:ss"
            clearable
            style="width: 100%"
          />
        </NFormItem>
        <NFormItem :label="$t('Description')" path="intro">
          <NInput 
            v-model:value="globalForm.intro"
            type="textarea"
            :placeholder="$t('Please enter description')"
            resizable
          />
        </NFormItem>
        <NFormItem :label="$t('Tags')" path="tags[]">
          <NDynamicTags v-model:value="globalForm['tags[]']" />
        </NFormItem>
        <NFormItem v-if="configStore.allowPublicUpload" :label="$t('Is Public')" path="is_public">
          <NSwitch
            v-model:value="globalForm.is_public"
          />
        </NFormItem>
      </NForm>
      <div class="flex justify-end mt-4">
        <NButton @click="globalFormVisible = false">{{ $t('Cancel') }}</NButton>
        <NButton type="primary" class="ml-2" @click="confirmGlobalForm">{{ $t('Confirm') }}</NButton>
      </div>
    </NModal>

    <!-- 文件设置模态框 -->
    <NModal
      v-model:show="fileFormVisible"
      preset="card"
      style="width: 90%; max-width: 600px;"
      :title="$t('File Settings')"
      :mask-closable="false"
    >
      <NForm
        ref="fileFormRef"
        :model="fileForm"
        label-placement="left"
        label-width="auto"
        require-mark-placement="right-hanging"
      >
        <NFormItem 
          v-if="currentFileIndex !== null && fileQueue[currentFileIndex]?.status === 'success'"
          :label="$t('Custom Name')" 
          path="name"
        >
          <NInput 
            v-model:value="fileForm.name" 
            :placeholder="$t('Please enter custom name')"
          />
        </NFormItem>
        
        <NFormItem 
          v-if="currentFileIndex !== null && fileQueue[currentFileIndex]?.status === 'success'"
          :label="$t('Description')" 
          path="intro"
        >
          <NInput 
            v-model:value="fileForm.intro"
            type="textarea"
            :placeholder="$t('Please enter description')"
            resizable
          />
        </NFormItem>
        
        <NFormItem 
          v-if="currentFileIndex === null || fileQueue[currentFileIndex]?.status !== 'success'"
          :label="$t('Storage Location')" 
          path="storage_id"
        >
          <NSelect
            v-model:value="fileForm.storage_id"
            :options="storages"
            :placeholder="$t('Please select storage location')"
            label-field="name"
            value-field="id"
            filterable
          />
        </NFormItem>
        
        <NFormItem 
          v-if="userStore.isLoggedIn && (currentFileIndex === null || fileQueue[currentFileIndex]?.status !== 'success')"
          :label="$t('Album')" 
          path="album_id"
        >
          <NSelect
            v-model:value="fileForm.album_id"
            :options="albums"
            :placeholder="$t('Please select album')"
            label-field="name"
            value-field="id"
            filterable
            clearable
          />
        </NFormItem>
        
        <NFormItem 
          v-if="currentFileIndex === null || fileQueue[currentFileIndex]?.status !== 'success'"
          :label="$t('Expiration Time')" 
          path="expired_at"
        >
          <NDatePicker
            v-model:formatted-value="fileForm.expired_at"
            type="datetime"
            :placeholder="$t('Select expiration time')"
            :is-date-disabled="(timestamp: number) => timestamp < Date.now()"
            value-format="yyyy-MM-dd HH:mm:ss"
            clearable
            style="width: 100%"
          />
        </NFormItem>
        
        <NFormItem 
          v-if="currentFileIndex === null || fileQueue[currentFileIndex]?.status !== 'success'"
          :label="$t('Description')" 
          path="intro"
        >
          <NInput 
            v-model:value="fileForm.intro"
            type="textarea"
            :placeholder="$t('Please enter description')"
            resizable
          />
        </NFormItem>
        
        <NFormItem :label="$t('Tags')" path="tags[]">
          <NDynamicTags v-model:value="fileForm['tags[]']" />
        </NFormItem>
        <NFormItem v-if="configStore.allowPublicUpload" :label="$t('Is Public')" path="is_public">
          <NSwitch
            v-model:value="fileForm.is_public"
          />
        </NFormItem>
      </NForm>
      <div class="flex justify-end mt-4">
        <NButton @click="fileFormVisible = false">{{ $t('Cancel') }}</NButton>
        <NButton type="primary" class="ml-2" @click="confirmFileForm">{{ $t('Confirm') }}</NButton>
      </div>
    </NModal>

    <!-- 添加嵌入代码模态框 -->
    <NModal
      v-model:show="embedCodesVisible"
      preset="card"
      style="width: 90%; max-width: 600px;"
      :title="$t('Embed Codes')"
    >
      <div v-if="currentEmbedFile">
        <div class="mb-4">
          <p class="text-sm text-gray-500 mb-2">{{ $t('Image') }}: {{ currentEmbedFile.file.name }}</p>
          <NImage
            v-if="currentEmbedFile.response && currentEmbedFile.response.data && currentEmbedFile.response.data.public_url"
            :src="currentEmbedFile.response.data.public_url"
            object-fit="contain"
            :width="150"
            class="rounded mb-3"
          />
        </div>

        <NTabs type="line">
          <NTabPane name="html" :tab="$t('HTML')">
            <NInputGroup>
              <NInput
                :value="getEmbedCode('html')"
                readonly
                type="textarea"
              />
              <NButton
                type="primary"
                ghost
                @click="copyText(getEmbedCode('html'))"
              >
                {{ $t('Copy') }}
              </NButton>
            </NInputGroup>
          </NTabPane>
          
          <NTabPane name="markdown" :tab="$t('Markdown')">
            <NInputGroup>
              <NInput
                :value="getEmbedCode('markdown')"
                readonly
                type="textarea"
              />
              <NButton
                type="primary"
                ghost
                @click="copyText(getEmbedCode('markdown'))"
              >
                {{ $t('Copy') }}
              </NButton>
            </NInputGroup>
          </NTabPane>
          
          <NTabPane name="markdown_with_link" :tab="$t('Markdown with Link')">
            <NInputGroup>
              <NInput
                :value="getEmbedCode('markdown_with_link')"
                readonly
                type="textarea"
              />
              <NButton
                type="primary"
                ghost
                @click="copyText(getEmbedCode('markdown_with_link'))"
              >
                {{ $t('Copy') }}
              </NButton>
            </NInputGroup>
          </NTabPane>
          
          <NTabPane name="bbcode" :tab="$t('BBCode')">
            <NInputGroup>
              <NInput
                :value="getEmbedCode('bbcode')"
                readonly
                type="textarea"
              />
              <NButton
                type="primary"
                ghost
                @click="copyText(getEmbedCode('bbcode'))"
              >
                {{ $t('Copy') }}
              </NButton>
            </NInputGroup>
          </NTabPane>
          
          <NTabPane name="url" :tab="$t('URL')">
            <NInputGroup>
              <NInput
                :value="getEmbedCode('url')"
                readonly
              />
              <NButton
                type="primary"
                ghost
                @click="copyText(getEmbedCode('url'))"
              >
                {{ $t('Copy') }}
              </NButton>
            </NInputGroup>
          </NTabPane>
        </NTabs>
      </div>
      
      <div class="flex justify-end mt-4">
        <NButton @click="embedCodesVisible = false">{{ $t('Close') }}</NButton>
      </div>
    </NModal>

    <!-- 错误详情模态框 -->
    <NModal
      v-model:show="errorModalVisible"
      preset="dialog"
      :title="$t('Upload Error Details')"
      :close-on-esc="true"
      style="width: 90%; max-width: 600px;"
    >
      <div class="error-details-content">
        <div class="text-red-500 mb-2">{{ $t('Error Message') }}:</div>
        <div class="bg-gray-100 dark:bg-gray-800 p-3 rounded overflow-auto max-h-80 whitespace-pre-wrap break-all text-sm">
          {{ currentErrorMessage }}
        </div>
      </div>
    </NModal>
  </div>
</template>

<script lang="ts" setup>
// Vue
import { ref, shallowRef, computed, onBeforeUnmount, onMounted, Teleport, watch, nextTick, type Component } from 'vue'

// Components
import UploadQueueItem from './UploadQueueItem.vue'
import LeafMark from '@/components/Leaf/LeafMark.vue'

// Naive UI
import {
  NDrawer,
  NDrawerContent,
  NButton,
  NScrollbar,
  NModal,
  NIcon,
  NTooltip,
  NForm,
  NFormItem,
  NSelect,
  NDynamicTags,
  NSwitch,
  NDatePicker,
  NInput,
  NInputGroup,
  NTabs,
  NTabPane,
  NImage,
  NText,
  NButtonGroup,
  NDropdown,
  useMessage,
  type FormInst
} from 'naive-ui'
import {
  CloseCircleOutline,
  TrashOutline,
  CloudUploadOutline,
  SettingsOutline,
  CopyOutline,
  FolderOutline,
  DownloadOutline,
  ChevronDownOutline
} from '@vicons/ionicons5'
// Router and i18n
import { useI18n } from 'vue-i18n'

// API
import { getUserAlbums, putUserPhotosUpdate } from '@/api'
import axios from 'axios'
import { v4 as uuidv4 } from 'uuid'

// Stores
import { useDeviceStore } from '@/stores/device'
import { useUserStore } from '@/stores/user'
import { useConfigStore } from '@/stores/config'
import { useUploadQueueStore, type UploadFile, type UploaderBinding } from '@/stores/uploadQueue'

// Utils
import pasteService from '@/utils/pasteService'
import { createConcurrencyLimiter } from '@/utils/concurrencyLimiter'
import dragDropService from '@/utils/dragDropService'
import numberUtils from '@/utils/number'
import { apiBaseUrl } from '@/utils/api'

const props = defineProps({
  endpoint: { type: String, default: `${apiBaseUrl}/upload` },
  maxFileSize: { type: Number, default: 5242880 },
  minFileSize: { type: Number, default: 0 },
  maxTotalFileSize: { type: Number, default: 0 },
  maxNumberOfFiles: { type: Number, default: 0 },
  minNumberOfFiles: { type: Number, default: 0 },
  allowedFileTypes: { type: Array, default: () => ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp', '.tif'] },
  concurrency: { type: Number, default: 3 },
  formData: { type: Object, default: () => ({}) },
  headers: { type: Object, default: () => ({}) },
  tip: { type: String, default: '' },
  defaultStorage: { type: String, default: '' },
  continueQueue: { type: Boolean, default: true }
})

// 定义事件
// files-added：队列中加入了新的待上传文件（选择、粘贴、拖拽文件，或图片编辑后替换为新文件）
const emit = defineEmits(['upload-success', 'upload-error', 'upload-progress', 'queue-change', 'files-added'])

// Stores and composables
const deviceStore = useDeviceStore()
const userStore = useUserStore()
const configStore = useConfigStore()
const uploadQueueStore = useUploadQueueStore()
const message = useMessage()
const i18n = useI18n()

// ===== Refs =====

// Template refs
const fileInputRef = ref<HTMLInputElement | null>(null)
const formRef = ref<FormInst | null>(null)
const fileFormRef = ref<FormInst | null>(null)

// ===== Computed Properties =====

// Queue related
const showQueue = computed({
  get: () => uploadQueueStore.showQueue,
  set: (value) => uploadQueueStore.showQueue = value
})
const queueWidth = computed(() => deviceStore.isMobile ? '100%' : '450px')
const fileQueue = computed(() => uploadQueueStore.fileQueue)
const hasFiles = computed(() => uploadQueueStore.hasFiles())
const isUploading = computed(() => uploadQueueStore.isUploading())
const uploadingCount = computed(() => uploadQueueStore.uploadingCount())
const overallProgress = computed(() => uploadQueueStore.overallProgress())
const hasUploadedFiles = computed(() => fileQueue.value.some(file => file.status === 'success'))
const successCount = computed(() => fileQueue.value.filter(f => f.status === 'success').length)

// Copy format
const copyFormat = ref<string>('url')
const copyFormatOptions = [
  { label: 'URL', key: 'url' },
  { label: 'HTML', key: 'html' },
  { label: 'Markdown', key: 'markdown' },
  { label: 'Markdown with Link', key: 'markdown_with_link' },
  { label: 'BBCode', key: 'bbcode' }
]
const copyFormatLabel = computed(() => copyFormatOptions.find(o => o.key === copyFormat.value)?.label || 'URL')

// ===== Reactive Variables =====

// Upload related
// 上传请求由 store 统一执行和调度，这里提供请求参数和事件回调
const uploaderBinding: UploaderBinding = {
  endpoint: () => props.endpoint,
  headers: () => props.headers as Record<string, any>,
  concurrency: () => props.concurrency,
  buildFormData: (file) => buildRequestFormData(file),
  onProgress: (file, progress) => emit('upload-progress', { file, progress }),
  onSuccess: (file, response) => emit('upload-success', { file, response }),
  onError: (file, error) => emit('upload-error', { file, error }),
}

// Thumbnail
// 限制同时生成缩略图的数量，避免一次选择大量图片时同时解码全部原图导致页面卡顿和内存暴涨
const limitThumbnail = createConcurrencyLimiter(2)

// Remote download
// 同时下载的远程图片数量
const REMOTE_DOWNLOAD_CONCURRENCY = 3
const showRemoteDownload = ref(false)
const remoteUrls = ref('')
const isDownloading = ref(false)
const downloadStatus = ref<Array<{url: string, status: 'pending' | 'downloading' | 'success' | 'error', error?: string}>>([])

// Image editing
// 图片编辑器体积较大（包含裁剪库），打开上传队列时才异步加载，见 ensureImageEditor
const imageEditorComponent = shallowRef<Component | null>(null)
let imageEditorLoading: Promise<void> | null = null
const showEditor = ref(false)
const currentEditingFile = ref<UploadFile | null>(null)
const selectedAspectRatio = ref<string>('free')


// 表单相关
const globalFormVisible = ref(false)
const fileFormVisible = ref(false)
const currentFileIndex = ref<number | null>(null)
const embedCodesVisible = ref(false)
const currentEmbedFile = ref<UploadFile | null>(null)
const errorModalVisible = ref(false)
const currentErrorMessage = ref('')

// 存储策略和相册
const storages = computed(() => configStore.group?.storages || [])
const albums = ref<any>([])

// 文件列表容器样式计算
const filesContainerStyle = computed(() => {
  const baseHeight = deviceStore.isMobile ? '80vh' : '100vh'
  const baseOffset = deviceStore.isMobile ? 170 : 222
  const remoteDownloadOffset = showRemoteDownload.value ? (deviceStore.isMobile ? 120 : 160) : 0
  const tipOffset = props.tip ? (deviceStore.isMobile ? 64 : 58) : 0
  const totalOffset = baseOffset + remoteDownloadOffset + tipOffset
  
  return {
    height: deviceStore.isMobile 
      ? `calc(${baseHeight} - ${totalOffset}px)` 
      : `calc(${baseHeight} - ${totalOffset}px)`
  }
})

// Forms
const getInitialStorageId = () => {
  if (props.defaultStorage) return props.defaultStorage
  const userDefaultStorageId = (userStore.profile?.options as any)?.default_storage_id
  if (userDefaultStorageId) {
    const storages = configStore.group?.storages || []
    const storageExists = storages.some(s => s.id === userDefaultStorageId)
    if (storageExists) return userDefaultStorageId
  }
  const storages = configStore.group?.storages || []
  return storages.length > 0 ? storages[0].id : null
}

const globalForm = ref<any>({
  storage_id: getInitialStorageId(),
  album_id: null,
  expired_at: null,
  intro: '',
  'tags[]': [],
  is_public: !!((userStore.profile?.options as any)?.default_public_upload && configStore.allowPublicUpload)
})

const fileForm = ref<any>(createDefaultFormData())

watch(() => (userStore.profile?.options as any)?.default_public_upload, (val) => {
  const allowed = !!configStore.allowPublicUpload
  globalForm.value.is_public = !!(val && allowed)
})

// Lifecycle
onMounted(() => {
  // 接管上传事件，路由切换后组件重新挂载，之前开始的上传完成时也会通知到当前组件
  uploadQueueStore.bindUploader(uploaderBinding)

  // 绑定粘贴和拖放事件，不等待相册列表加载，避免加载期间拖入的图片被浏览器直接打开
  if (typeof window !== 'undefined') {
    pasteService.register(handlePaste)
    dragDropService.register(handleDragDrop)
  }

  fetchUserAlbums()
})

onBeforeUnmount(() => {
  if (typeof window !== 'undefined') {
    pasteService.unregister()
    dragDropService.unregister()
  }

  uploadQueueStore.unbindUploader(uploaderBinding)

  // 队列保存在 store 中，组件卸载后文件仍在队列里，不能释放它们的对象URL，否则重新挂载后预览和编辑会失效
})

// Watchers

// 打开上传队列时预先加载图片编辑器，编辑按钮只在队列中
watch(showQueue, (show) => {
  if (show) {
    ensureImageEditor().catch(() => {
      // 预加载失败时忽略，打开编辑器时会重试
    })
  }
}, { immediate: true })

// 监听用户登录状态变化，获取相册列表
watch(() => userStore.isLoggedIn, (isLoggedIn) => {
  if (isLoggedIn && albums.value.length === 0) {
    fetchUserAlbums()
  }
})

watch(() => configStore.group?.storages, () => {
  const currentStorageId = globalForm.value.storage_id
  if (currentStorageId) {
    const storages = configStore.group?.storages || []
    const storageExists = storages.some(s => s.id === currentStorageId)
    if (!storageExists) {
      const newStorageId = getInitialStorageId()
      globalForm.value.storage_id = newStorageId
      fileForm.value.storage_id = newStorageId
    }
  }
})

// ===== 表单数据处理辅助函数 =====

/**
 * 创建默认的表单数据结构
 */
function createDefaultFormData() {
  return {
    name: '',
    storage_id: getInitialStorageId(),
    album_id: null,
    expired_at: null,
    intro: '',
    'tags[]': [],
    is_public: !!((userStore.profile?.options as any)?.default_public_upload && configStore.allowPublicUpload)
  }
}

/**
 * 从服务器响应中解析标签数组
 */
function parseTagsFromResponse(tags: any): string[] {
  if (!tags || !Array.isArray(tags)) return []
  
  return tags.map((tag: any) => {
    if (typeof tag === 'string') return tag
    if (tag && typeof tag === 'object' && tag.name) return tag.name
    return null
  }).filter((tag: any) => tag !== null)
}

/**
 * 清理标签数组，过滤无效值
 */
function sanitizeTags(tags: any): string[] {
  if (!Array.isArray(tags)) return []
  return tags.filter((tag: any) => tag !== null && tag !== undefined && tag !== '')
}

/**
 * 获取文件的表单数据
 * 数据优先级：服务器数据 > 表单数据 > 默认值
 */
function getFileFormData(file: UploadFile): Record<string, any> {
  const serverData = file.response?.data || {}
  const formData = file.formData || {}
  
  // 处理标签数据，优先使用服务器数据，如果没有或为空则使用表单数据
  let tags: string[] = []
  if (serverData.tags && Array.isArray(serverData.tags) && serverData.tags.length > 0) {
    tags = parseTagsFromResponse(serverData.tags)
  } else if (formData['tags[]'] && Array.isArray(formData['tags[]']) && formData['tags[]'].length > 0) {
    tags = sanitizeTags(formData['tags[]'])
  }
  
  return {
    name: serverData.name || formData.name || file.file.name,
    storage_id: serverData.storage_id || formData.storage_id || getInitialStorageId(),
    album_id: serverData.album_id || formData.album_id || null,
    expired_at: serverData.expired_at || formData.expired_at || null,
    intro: serverData.intro !== undefined ? serverData.intro : (formData.intro || ''),
    'tags[]': tags,
    is_public: serverData.is_public !== undefined ? Boolean(serverData.is_public) :
               (formData.is_public !== undefined ? Boolean(formData.is_public) : globalForm.value.is_public)
  }
}

/**
 * 更新文件数据，同时更新服务器数据和表单数据，保持一致性
 */
function updateFileData(file: UploadFile, newData: Record<string, any>) {
  if (file.response?.data) {
    file.response.data = {
      ...file.response.data,
      ...newData,
      tags: newData.tags ? newData.tags.map((tag: string) => ({ name: tag })) : file.response.data.tags
    }
  }
  
  file.formData = {
    ...file.formData,
    ...newData,
    'tags[]': newData.tags || newData['tags[]'] || file.formData?.['tags[]'] || []
  }
}

// ===== 主要方法 =====

// Album management
async function fetchUserAlbums() {
  if (!userStore.isLoggedIn) return
  
  try {
    const response = await getUserAlbums({
      query: {
        page: 1,
        per_page: 100
      }
    })
    const albumsData = response.data?.data?.data || response.data?.data || response.data || []
    albums.value = Array.isArray(albumsData) ? albumsData : []
  } catch (error) {
    albums.value = []
  }
}

function selectFiles() {
  fileInputRef.value?.click()
}

function handleFileSelect(event: Event) {
  const input = event.target as HTMLInputElement
  if (!input.files || input.files.length === 0) return

  const files = Array.from(input.files)
  input.value = ''
  
  processFiles(files)
}

function processFiles(files: File[]) {
  // 验证文件类型
  const invalidFiles = files.filter(file => {
    const ext = '.' + file.name.split('.').pop()?.toLowerCase()
    return !props.allowedFileTypes.includes(ext)
  })

  if (invalidFiles.length > 0) {
    message.error(`不支持的文件类型: ${invalidFiles.map(f => f.name).join(', ')}`)
    return
  }

  const validFiles = files.filter(file => !invalidFiles.includes(file))
  if (validFiles.length === 0) return

  const uploadFiles: UploadFile[] = []

  validFiles.forEach(file => {
    if (props.maxFileSize > 0 && file.size > props.maxFileSize) {
      message.error(`文件 ${file.name} 大小超过限制 ${numberUtils.fileSize(props.maxFileSize)}`)
      return
    }

    if (props.minFileSize > 0 && file.size < props.minFileSize) {
      message.error(`文件 ${file.name} 大小低于最小限制 ${numberUtils.fileSize(props.minFileSize)}`)
      return
    }

    uploadFiles.push(createUploadFile(file))
  })

  // 添加到队列
  enqueueFiles(uploadFiles)
  uploadQueueStore.showQueue = true

  emit('queue-change', fileQueue.value)

  if (uploadFiles.length > 0) {
    emit('files-added', uploadFiles)
  }
}

function createUploadFile(file: File): UploadFile {
  return {
    id: uuidv4(),
    file,
    objectUrl: URL.createObjectURL(file),
    thumbnail: null,
    status: 'pending',
    progress: 0,
    error: null,
    response: null,
    formData: {}
  }
}

/**
 * 将文件加入队列，加入队列后再生成缩略图，缩略图通过队列中的文件写入
 */
function enqueueFiles(files: UploadFile[]) {
  uploadQueueStore.addFiles(files)
  files.forEach(file => createThumbnail(file))
}

/**
 * 生成缩略图，排队执行，同时生成的数量受限
 */
function createThumbnail(file: UploadFile) {
  const { id, objectUrl } = file
  limitThumbnail(() => generateThumbnail(id, objectUrl))
}

/**
 * 文件仍在队列中且没有被替换（例如图片编辑后会替换为新的文件和对象URL）
 */
function isThumbnailSourceCurrent(id: string, objectUrl: string): boolean {
  const file = fileQueue.value.find(item => item.id === id)
  return !!file && file.objectUrl === objectUrl
}

function generateThumbnail(id: string, objectUrl: string): Promise<void> {
  return new Promise<void>((resolve) => {
    if (!isThumbnailSourceCurrent(id, objectUrl)) {
      resolve()
      return
    }

    let img: HTMLImageElement | null = new Image()

    // 结束后释放图片引用（img 为 null 表示已结束），便于回收解码后的原图
    const finish = () => {
      if (!img) return
      img.onload = null
      img.onerror = null
      img = null
      resolve()
    }

    const draw = () => {
      if (!img) return

      try {
        if (!isThumbnailSourceCurrent(id, objectUrl)) return

        const canvas = document.createElement('canvas')
        const ctx = canvas.getContext('2d')

        const MAX_WIDTH = 160
        const MAX_HEIGHT = 160
        let width = img.width
        let height = img.height

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width
            width = MAX_WIDTH
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height
            height = MAX_HEIGHT
          }
        }

        canvas.width = width
        canvas.height = height

        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height)
          // 只通过 store 写入缩略图，写入响应式代理才能触发视图更新
          uploadQueueStore.updateFileThumbnail(id, canvas.toDataURL('image/jpeg'))
        }
      } catch {
        // 缩略图生成失败，不打印错误信息
      } finally {
        finish()
      }
    }

    img.decoding = 'async'
    img.onload = () => {
      // 先异步解码，绘制到 canvas 时不再在主线程上同步解码原图；解码失败时直接绘制
      img?.decode().then(draw, draw)
    }
    img.onerror = () => {
      // 缩略图生成失败，不打印错误信息
      finish()
    }

    img.src = objectUrl
  })
}

function removeFile(file: UploadFile) {
  if (file.status === 'uploading') {
    cancelUpload(file)
  }

  if (file.objectUrl) {
    URL.revokeObjectURL(file.objectUrl)
  }

  uploadQueueStore.removeFile(file.id)
  emit('queue-change', fileQueue.value)
}

function removeAll() {
  // 取消进行中的上传，这些文件会保留在队列中并恢复为待上传
  uploadQueueStore.cancelAllUploads()

  // 只释放会被移除的文件（上传成功或失败）的对象URL，保留在队列中的文件仍需要使用
  fileQueue.value.forEach(file => {
    if ((file.status === 'success' || file.status === 'error') && file.objectUrl) {
      URL.revokeObjectURL(file.objectUrl)
    }
  })

  uploadQueueStore.clearQueue()
  emit('queue-change', fileQueue.value)
}

// 检查并重新创建无效的blob URL
async function ensureValidBlobUrl(file: UploadFile): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image()

    img.onload = () => {
      resolve(file.objectUrl)
    }

    img.onerror = () => {
      if (file.objectUrl) {
        URL.revokeObjectURL(file.objectUrl)
      }
      const newObjectUrl = URL.createObjectURL(file.file)
      file.objectUrl = newObjectUrl

      const queueIndex = fileQueue.value.findIndex(f => f.id === file.id)
      if (queueIndex !== -1) {
        fileQueue.value[queueIndex].objectUrl = newObjectUrl
        createThumbnail(fileQueue.value[queueIndex])
      }

      resolve(newObjectUrl)
    }

    img.src = file.objectUrl
  })
}

/**
 * 加载图片编辑器组件
 */
function ensureImageEditor(): Promise<void> {
  // 加载成功后一直复用同一个已完成的 Promise
  imageEditorLoading ??= import('../ImageEditor/ImageEditor.vue')
    .then(module => {
      // shallowRef 不会把组件对象转为响应式
      imageEditorComponent.value = module.default
    })
    .catch(error => {
      // 加载失败时允许下次重试
      imageEditorLoading = null
      throw error
    })

  return imageEditorLoading
}

async function editImage(originalFile: UploadFile) {
  // 确保blob URL有效
  const validObjectUrl = await ensureValidBlobUrl(originalFile)

  // 编辑器依赖打开状态的变化完成初始化，需要先以关闭状态挂载编辑器，再打开
  try {
    await ensureImageEditor()
    await nextTick()
  } catch (error: any) {
    message.error(error?.message || '编辑器加载失败')
    return
  }

  currentEditingFile.value = {
    ...originalFile,
    objectUrl: validObjectUrl
  }
  showEditor.value = true

  selectedAspectRatio.value = 'free'
}

function cancelEdit() {
  showEditor.value = false
  currentEditingFile.value = null
}

/**
 * 编辑结果的导出格式：png、webp 按原格式导出（保留透明通道），其余格式导出为 JPEG
 */
function getEditOutputType(ext: string | undefined): string {
  if (ext === 'png') return 'image/png'
  if (ext === 'webp') return 'image/webp'
  return 'image/jpeg'
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string): Promise<Blob | null> {
  return new Promise(resolve => canvas.toBlob(resolve, type, 0.9))
}

/**
 * 替换文件扩展名，没有扩展名的文件名保持不变
 */
function replaceExtension(fileName: string, ext: string): string {
  const dot = fileName.lastIndexOf('.')
  if (dot <= 0) return fileName
  return `${fileName.slice(0, dot)}.${ext}`
}

// 处理ImageEditor确认事件
async function handleEditorConfirm(result: { canvas: HTMLCanvasElement, filters: any }) {
  if (!result.canvas || !currentEditingFile.value) return

  const editingFile = currentEditingFile.value
  const originalFileName = editingFile.file.name
  const originalExt = originalFileName.split('.').pop()?.toLowerCase()

  let type = getEditOutputType(originalExt)
  let blob = await canvasToBlob(result.canvas, type)

  // 浏览器不支持导出该格式时会返回其他格式，回退为 JPEG
  if (type !== 'image/jpeg' && (!blob || blob.type !== type)) {
    type = 'image/jpeg'
    blob = await canvasToBlob(result.canvas, type)
  }

  if (!blob || currentEditingFile.value !== editingFile) return

  // 导出为 JPEG 时扩展名同步改为 jpg，保持文件名、文件类型与内容一致
  const fileName = type === 'image/jpeg' && originalExt !== 'jpg' && originalExt !== 'jpeg'
    ? replaceExtension(originalFileName, 'jpg')
    : originalFileName
  const newFile = new File([blob], fileName, { type })

  // 按文件 ID 查找，编辑期间文件可能已被移除
  const oldFile = fileQueue.value.find(file => file.id === editingFile.id)
  if (!oldFile) {
    cancelEdit()
    return
  }

  const oldObjectUrl = oldFile.objectUrl
  const objectUrl = URL.createObjectURL(newFile)

  const updatedFile: UploadFile = {
    ...oldFile,
    file: newFile,
    objectUrl,
    thumbnail: null,
    status: 'pending',
    progress: 0,
    error: null,
    response: null
  }

  // 编辑期间文件可能已经开始上传，替换时会中止旧文件的上传，避免旧文件的上传结果覆盖编辑后的文件
  uploadQueueStore.replaceFile(oldFile.id, updatedFile)
  createThumbnail(updatedFile)

  showEditor.value = false
  currentEditingFile.value = null

  setTimeout(() => {
    if (oldObjectUrl) {
      URL.revokeObjectURL(oldObjectUrl)
    }
  }, 100)

  emit('queue-change', fileQueue.value)
  emit('files-added', [updatedFile])
}

/**
 * 手动上传单个文件（含失败重试），达到并发上限时等待空闲名额后再上传
 */
function uploadFile(file: UploadFile) {
  uploadQueueStore.requestUpload(file.id, uploaderBinding)
}

/**
 * 构建上传请求的表单
 */
function buildRequestFormData(file: UploadFile): FormData {
  const formData = new FormData()
  formData.append('file', file.file)

  // 合并表单数据
  const mergedData = prepareFormData(file)
  Object.entries(mergedData).forEach(([key, value]) => {
    if (value !== null && value !== undefined && value !== '') {
      if (Array.isArray(value)) {
        const appendKey = key.endsWith('[]') ? key : `${key}[]`
        value.forEach(item => formData.append(appendKey, item))
      } else {
        formData.append(key, value)
      }
    }
  })

  return formData
}

function prepareFormData(file: UploadFile): Record<string, any> {
  const baseFormData = { ...props.formData }
  const globalSettings = { ...globalForm.value }
  const fileSettings = file.formData || {}

  const mergedData = { ...baseFormData, ...globalSettings, ...fileSettings }

  // 转换is_public为API期望的格式
  if (mergedData.is_public !== undefined) {
    mergedData.is_public = mergedData.is_public ? 1 : 0
  }

  // 过滤空值
  Object.keys(mergedData).forEach(key => {
    if (mergedData[key] === null || mergedData[key] === undefined || mergedData[key] === '') {
      delete mergedData[key]
    }
  })

  return mergedData
}

function cancelUpload(file: UploadFile) {
  uploadQueueStore.cancelUpload(file.id)
}

function cancelAllUploads() {
  uploadQueueStore.cancelAllUploads()
}

function uploadAll() {
  // 用户点击全部上传，包含之前取消过的文件
  if (!uploadQueueStore.uploadAll(uploaderBinding, true)) {
    message.info('没有待上传的文件')
  }
}

/**
 * 选择文件后自动上传：上传队列中的待上传文件，用户取消过的文件不会被自动重新上传
 */
function autoUpload() {
  uploadQueueStore.uploadAll(uploaderBinding, false)
}

function retryUpload(file: UploadFile) {
  uploadQueueStore.updateFileStatus(file.id, 'pending', 0, null)
  uploadFile(file)
}

function openFloatingQueue(event: Event) {
  event.preventDefault()
  uploadQueueStore.showQueue = true
}

function copyImageUrl(file: UploadFile) {
  const url = file.response.data.public_url
  
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url).then(() => {
      message.success('链接已复制到剪贴板')
    }).catch(() => {
      fallbackCopyTextToClipboard(url)
    })
  } else {
    fallbackCopyTextToClipboard(url)
  }
}

function fallbackCopyTextToClipboard(text: string) {
  const textArea = document.createElement('textarea')
  textArea.value = text
  textArea.style.position = 'fixed'
  textArea.style.left = '-999999px'
  textArea.style.top = '-999999px'
  document.body.appendChild(textArea)
  textArea.focus()
  textArea.select()
  
  try {
    const successful = document.execCommand('copy')
    if (successful) {
      message.success('链接已复制到剪贴板')
    } else {
      message.error('复制失败')
    }
  } catch (err) {
    message.error('复制失败')
  } finally {
    document.body.removeChild(textArea)
  }
}


function showEmbedCodes(file: UploadFile) {
  currentEmbedFile.value = file
  embedCodesVisible.value = true
}

function showErrorDetails(errorMessage: string) {
  currentErrorMessage.value = errorMessage
  errorModalVisible.value = true
}

function openGlobalForm() {
  // 如果相册为空，尝试重新获取
  if (userStore.isLoggedIn && albums.value.length === 0) {
    fetchUserAlbums()
  }
  
  globalFormVisible.value = true
}

function confirmGlobalForm() {
  if (!formRef.value) return
  
  formRef.value.validate((errors) => {
    if (!errors) {
      // 应用全局设置到所有文件
      applyGlobalSettingsToAllFiles()
      globalFormVisible.value = false
      message.success('全局设置已保存并应用到未上传的文件')
    }
  })
}

/**
 * 将全局设置应用到所有未上传的文件
 */
function applyGlobalSettingsToAllFiles() {
  // 准备要应用的全局设置数据
  const globalSettings = {
    storage_id: globalForm.value.storage_id,
    album_id: globalForm.value.album_id,
    expired_at: globalForm.value.expired_at,
    intro: globalForm.value.intro,
    'tags[]': sanitizeTags(globalForm.value['tags[]']),
    is_public: globalForm.value.is_public
  }

  // 只应用到未上传成功的文件
  fileQueue.value.forEach(file => {
    if (file.status !== 'success') {
      // 未上传或上传失败的文件，更新其 formData
      file.formData = {
        ...file.formData,
        ...globalSettings
      }
    }
  })
}

function openFileForm(file: UploadFile) {
  // 如果相册为空，尝试重新获取
  if (userStore.isLoggedIn && albums.value.length === 0) {
    fetchUserAlbums()
  }
  
  currentFileIndex.value = fileQueue.value.findIndex(item => item.id === file.id)
  
  // 使用统一的数据获取逻辑
  fileForm.value = getFileFormData(file)
  fileFormVisible.value = true
}

async function confirmFileForm() {
  if (!fileFormRef.value || currentFileIndex.value === null) return
  
  const index = currentFileIndex.value
  const file = fileQueue.value[index]
  
  if (file.status === 'success' && file.response?.data?.id) {
    // 已上传成功的文件，调用更新接口
    try {
      const updateData: any = {
        ids: [file.response.data.id],
        name: fileForm.value.name,
        album_id: fileForm.value.album_id || null,
        is_public: fileForm.value.is_public ? 1 : 0,
        intro: fileForm.value.intro || '',
        expired_at: fileForm.value.expired_at,
        tags: sanitizeTags(fileForm.value['tags[]'])
      }

      await putUserPhotosUpdate({ body: updateData })
      
      // 使用统一的数据更新函数
      updateFileData(file, {
        name: updateData.name,
        album_id: updateData.album_id,
        is_public: Boolean(updateData.is_public),
        intro: updateData.intro,
        expired_at: updateData.expired_at,
        tags: updateData.tags
      })
      
      message.success('文件信息已更新')
      fileFormVisible.value = false
    } catch (error: any) {
      message.error(error.response?.data?.message || '更新失败')
    }
  } else {
    // 未上传或上传失败的文件，保存表单数据
    file.formData = {
      name: fileForm.value.name,
      storage_id: fileForm.value.storage_id,
      album_id: fileForm.value.album_id,
      is_public: fileForm.value.is_public,
      intro: fileForm.value.intro || '',
      expired_at: fileForm.value.expired_at,
      'tags[]': sanitizeTags(fileForm.value['tags[]'])
    }
    
    message.success('文件设置已保存，将在上传时应用')
    fileFormVisible.value = false
  }
}

function handlePaste(event: Event) {
  const clipboardEvent = event as ClipboardEvent
  if (!clipboardEvent.clipboardData) return

  const items = clipboardEvent.clipboardData.items
  const files: File[] = []

  for (let i = 0; i < items.length; i++) {
    const item = items[i]
    
    if (item.type.indexOf('image') !== -1) {
      const file = item.getAsFile()
      if (file) {
        files.push(file)
      }
    }
  }

  if (files.length > 0) {
    processFiles(files)
  }
}

function handleDragDrop(files: FileList) {
  if (files.length === 0) return
  processFiles(Array.from(files))
}

// 根据格式生成单个文件的链接文本
function formatFileLink(file: UploadFile, format: string): string {
  const url = file.response.data.public_url
  const name = file.response.data.name || file.file.name
  switch (format) {
    case 'html':
      return `<img src="${url}" alt="${name}" />`
    case 'markdown':
      return `![${name}](${url})`
    case 'markdown_with_link':
      return `[![${name}](${url})](${url})`
    case 'bbcode':
      return `[img]${url}[/img]`
    case 'url':
    default:
      return url
  }
}

// 复制所有图片链接（指定格式）
function copyAllInFormat(format: string) {
  const uploadedFiles = fileQueue.value.filter(file => file.status === 'success')
  if (uploadedFiles.length === 0) {
    message.info('没有已上传的文件')
    return
  }

  const text = uploadedFiles.map(file => formatFileLink(file, format)).join('\n')
  copyText(text)
}

// 下拉选择格式后复制
function handleCopyFormatSelect(key: string) {
  copyFormat.value = key
  copyAllInFormat(key)
}

// 获取嵌入代码
function getEmbedCode(type: string): string {
  if (!currentEmbedFile.value || !currentEmbedFile.value.response || !currentEmbedFile.value.response.data) {
    return ''
  }
  
  const url = currentEmbedFile.value.response.data.public_url
  const name = currentEmbedFile.value.response.data.name || currentEmbedFile.value.file.name
  
  switch (type) {
    case 'html':
      return `<img src="${url}" alt="${name}" />`
    case 'markdown':
      return `![${name}](${url})`
    case 'markdown_with_link':
      return `[![${name}](${url})](${url})`
    case 'bbcode':
      return `[img]${url}[/img]`
    case 'url':
    default:
      return url
  }
}

// 复制文本到剪贴板
function copyText(text: string) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => {
      message.success('复制成功')
    }).catch(() => {
      fallbackCopyTextToClipboard(text)
    })
  } else {
    fallbackCopyTextToClipboard(text)
  }
}

// 获取下载状态文本
function getStatusText(status: string): string {
  switch (status) {
    case 'pending':
      return i18n.t('Waiting')
    case 'downloading':
      return i18n.t('Downloading')
    case 'success':
      return i18n.t('Success')
    case 'error':
      return i18n.t('Failed')
    default:
      return ''
  }
}

// 获取下载状态颜色
function getStatusColor(status: string): string {
  switch (status) {
    case 'pending':
      return 'text-gray-500'
    case 'downloading':
      return 'text-blue-500'
    case 'success':
      return 'text-green-500'
    case 'error':
      return 'text-red-500'
    default:
      return 'text-gray-500'
  }
}

function startRemoteDownload() {
  if (!remoteUrls.value.trim()) {
    message.error(i18n.t('Please enter image URLs'))
    return
  }

  const urls = remoteUrls.value
    .split('\n')
    .map(url => url.trim())
    .filter(url => url.length > 0)

  if (urls.length === 0) {
    message.error(i18n.t('No valid URLs found'))
    return
  }

  isDownloading.value = true
  downloadStatus.value = urls.map(url => ({ url, status: 'pending' }))

  // 并发下载图片，同时下载的数量受限，每个链接的下载互不影响
  const limitDownload = createConcurrencyLimiter(REMOTE_DOWNLOAD_CONCURRENCY)

  Promise.allSettled(urls.map((url, index) => limitDownload(() => downloadRemoteImage(url, index)))).finally(() => {
    isDownloading.value = false
  })
}

async function downloadRemoteImage(url: string, index: number) {
  downloadStatus.value[index].status = 'downloading'

  try {
    // 验证URL格式
    const urlPattern = /^https?:\/\/.+\.(jpg|jpeg|png|gif|bmp|webp|tif)(\?.*)?$/i
    if (!urlPattern.test(url)) {
      throw new Error('不支持的图片格式或无效的URL')
    }

    const response = await axios.get(url, {
      responseType: 'blob',
      timeout: 30000
    })

    // 生成文件名
    let filename = 'remote-image'
    try {
      const urlParts = new URL(url)
      filename = urlParts.pathname.split('/').pop() || 'remote-image'

      if (!filename.includes('.')) {
        const mimeType = response.data.type
        const extension = mimeType.split('/')[1] || 'jpg'
        filename += `.${extension}`
      }
    } catch {
      filename = 'remote-image.jpg'
    }

    const file = new File([response.data], filename, { type: response.data.type })

    if (file.size === 0) {
      throw new Error('文件大小为0，可能是无效的图片')
    }

    downloadStatus.value[index].status = 'success'

    // 添加到上传队列
    enqueueFiles([createUploadFile(file)])
  } catch (error: any) {
    downloadStatus.value[index] = {
      ...downloadStatus.value[index],
      status: 'error',
      error: error.message || '下载失败'
    }
  }
}

// 暴露方法供外部调用
defineExpose({
  selectFiles,
  uploadAll,
  autoUpload,
  cancelAllUploads,
  removeAll: () => uploadQueueStore.clearQueue(),
  getFiles: () => fileQueue.value,
  showUploadQueue: () => { uploadQueueStore.showQueue = true },
  getUploadingCount: () => fileQueue.value.filter(file => file.status === 'uploading').length,
  isUploading: () => fileQueue.value.some(file => file.status === 'uploading')
})
</script>

<style scoped>
.image-uploader {
  position: relative;
}

.upload-queue-drawer :deep(.n-drawer-content) {
  padding: 16px;
}

.files-container {
  overflow: hidden;
}

/* ===== 队列抽屉内部 ===== */
.uq-head {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 700;
  letter-spacing: .02em;
  color: #14532d;
}
.dark .uq-head { color: #d9f5e5; }
.uq-count {
  padding: 1px 9px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: #10994f;
  background: rgba(65, 211, 131, .14);
}
.dark .uq-count { color: #7ee8ad; background: rgba(65, 211, 131, .14); }
/* 总进度：标题下方的细线，不占高度 */
.uq-head-progress {
  position: absolute;
  left: 0;
  right: 0;
  bottom: -10px;
  height: 3px;
  border-radius: 999px;
  background: rgba(65, 211, 131, .15);
  overflow: hidden;
}
.uq-head-progress i {
  position: absolute;
  inset: 0 auto 0 0;
  border-radius: inherit;
  background: linear-gradient(90deg, #7ee8ad, #1bb964);
  transition: width .3s ease;
}

.uq-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 14px;
}
.uq-toolbar :deep(.n-button) { --n-border-radius: 12px !important; }
.uq-toolbar :deep(.n-button.uq-go) {
  box-shadow: 0 8px 18px -10px rgba(16, 153, 79, .9);
  background-image: linear-gradient(135deg, #34d399, #10994f);
}
.uq-toolbar :deep(.n-button.uq-go.n-button--disabled) { box-shadow: none; }

.uq-panel {
  padding: 14px;
  border-radius: 18px;
  border: 1px solid rgba(255, 255, 255, .8);
  background: linear-gradient(160deg, rgba(255, 255, 255, .72), rgba(255, 255, 255, .45));
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .8);
}
.dark .uq-panel { border-color: rgba(255, 255, 255, .07); background: rgba(255, 255, 255, .04); box-shadow: none; }

.uq-tip {
  padding: 8px 12px;
  border-radius: 12px;
  font-size: 12px;
  line-height: 1.6;
  color: #3f6b53;
  background: rgba(65, 211, 131, .1);
}
.dark .uq-tip { color: #a7d7bc; background: rgba(65, 211, 131, .08); }

/* 空队列：可点击的虚线投放区 */
.uq-empty {
  display: flex;
  width: 100%;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 36px 16px;
  border-radius: 20px;
  border: 1.5px dashed rgba(65, 211, 131, .45);
  background: radial-gradient(circle at 50% 0%, rgba(126, 232, 173, .18), rgba(126, 232, 173, 0) 70%), rgba(255, 255, 255, .4);
  text-align: center;
  cursor: pointer;
  transition: border-color .25s ease, background-color .25s ease, transform .25s ease;
}
.uq-empty:hover { border-color: #1bb964; transform: translateY(-2px); }
.dark .uq-empty { background: radial-gradient(circle at 50% 0%, rgba(65, 211, 131, .12), rgba(65, 211, 131, 0) 70%), rgba(255, 255, 255, .03); }
.uq-empty-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 54px;
  height: 54px;
  margin-bottom: 4px;
  border-radius: 18px;
  color: #fff;
  background: linear-gradient(135deg, #41d383, #10994f);
  box-shadow: 0 12px 24px -12px rgba(16, 153, 79, .9);
}

/* ===== 悬浮队列按钮：玻璃胶囊 + 环形进度 ===== */
.floating-queue-button {
  position: fixed;
  right: 16px;
  bottom: 16px;
  z-index: 50;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 16px 6px 6px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, .8);
  background: linear-gradient(160deg, rgba(255, 255, 255, .82), rgba(255, 255, 255, .58));
  -webkit-backdrop-filter: blur(16px) saturate(170%);
  backdrop-filter: blur(16px) saturate(170%);
  box-shadow: 0 14px 30px -14px rgba(16, 70, 40, .45), inset 0 1px 0 rgba(255, 255, 255, .85);
  cursor: pointer;
  user-select: none;
  pointer-events: auto;
  transition: transform .3s cubic-bezier(.2, .8, .2, 1), box-shadow .3s ease;
}
.floating-queue-button:hover {
  transform: translateY(-3px);
  box-shadow: 0 20px 36px -14px rgba(16, 70, 40, .55), 0 0 0 1px rgba(65, 211, 131, .2), inset 0 1px 0 rgba(255, 255, 255, .9);
}
.dark .floating-queue-button {
  border-color: rgba(255, 255, 255, .08);
  background: linear-gradient(160deg, rgba(34, 48, 41, .85), rgba(18, 26, 22, .75));
  box-shadow: 0 16px 34px -14px rgba(0, 0, 0, .75), inset 0 1px 0 rgba(255, 255, 255, .08);
}
.fq-icon {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  color: #fff;
  background: linear-gradient(135deg, #41d383, #10994f);
  box-shadow: 0 8px 16px -8px rgba(16, 153, 79, .9);
}
.fq-icon .fq-ring-svg {
  position: absolute;
  inset: -4px;
  width: 52px;
  height: 52px;
  transform: rotate(-90deg);
  overflow: visible;
}
.fq-ring-bg, .fq-ring { fill: none; stroke-width: 3; }
.fq-ring-bg { stroke: rgba(65, 211, 131, .18); }
.fq-ring { stroke: #1bb964; stroke-linecap: round; stroke-dasharray: 125.66; transition: stroke-dashoffset .35s ease; }
.dark .fq-ring { stroke: #7ee8ad; }
.floating-queue-button.is-uploading .fq-icon > .n-icon { animation: fq-bob 1.2s ease-in-out infinite; }
@keyframes fq-bob { 0%, 100% { transform: translateY(1px); } 50% { transform: translateY(-2px); } }
.fq-text { display: flex; flex-direction: column; line-height: 1.25; }
.fq-text b { font-size: 13px; font-weight: 600; color: #14532d; white-space: nowrap; font-variant-numeric: tabular-nums; }
.fq-text small { font-size: 11px; color: #6b7c73; font-variant-numeric: tabular-nums; }
.dark .fq-text b { color: #d9f5e5; }
.dark .fq-text small { color: #9fb3a8; }

/* 移动端：位于底部导航上方，只显示圆形按钮 */
@media (max-width: 768px) {
  .floating-queue-button { right: 12px; bottom: 96px; padding: 5px; }
  .fq-text { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .floating-queue-button { transition: none; }
  .floating-queue-button.is-uploading .fq-icon > .n-icon { animation: none; }
}

/* 为抽屉内的滚动区域增加自定义样式 */
:deep(.n-drawer-content-wrapper) {
  overflow: hidden !important;
}

:deep(.n-drawer-body.NScrollbar>.NScrollbar-container) {
  overflow: hidden !important;
}

/* 确保文件列表容器内的滚动条正常工作 */
.files-container :deep(.NScrollbar) {
  height: 100% !important;
}

.files-container :deep(.NScrollbar-container) {
  height: 100% !important;
}

.files-container :deep(.NScrollbar-content) {
  min-height: 100% !important;
}

/* 错误提示 tooltip 的样式已随文件项移到 UploadQueueItem.vue */

</style>

<style>
/* 队列抽屉：传送到 body，样式不能用 scoped。电脑端为右侧悬浮玻璃面板（与侧栏一致），手机端为底部圆角面板 */
.n-drawer.upload-queue-drawer {
  --n-color: rgba(246, 251, 248, .8) !important;
  --n-header-border-bottom: 1px solid rgba(65, 211, 131, .14) !important;
  -webkit-backdrop-filter: blur(24px) saturate(180%);
  backdrop-filter: blur(24px) saturate(180%);
  box-shadow: 0 30px 70px -28px rgba(16, 70, 40, .5), inset 0 1px 0 rgba(255, 255, 255, .85) !important;
  background-image: radial-gradient(28rem 18rem at 100% 0%, rgba(126, 232, 173, .22), rgba(126, 232, 173, 0) 70%);
}
.n-drawer.upload-queue-drawer.n-drawer--right-placement {
  top: 12px !important;
  bottom: 12px !important;
  right: 12px !important;
  max-width: calc(100vw - 24px);
  border-radius: 26px;
  border: 1px solid rgba(255, 255, 255, .8);
  overflow: hidden;
}
.n-drawer.upload-queue-drawer.n-drawer--bottom-placement {
  border-radius: 26px 26px 0 0;
  border-top: 1px solid rgba(255, 255, 255, .8);
  overflow: hidden;
}
.dark .n-drawer.upload-queue-drawer {
  --n-color: rgba(20, 29, 24, .84) !important;
  --n-header-border-bottom: 1px solid rgba(255, 255, 255, .06) !important;
  border-color: rgba(255, 255, 255, .07);
  box-shadow: 0 30px 70px -24px rgba(0, 0, 0, .8), inset 0 1px 0 rgba(255, 255, 255, .06) !important;
  background-image: radial-gradient(28rem 18rem at 100% 0%, rgba(65, 211, 131, .12), rgba(65, 211, 131, 0) 70%);
}
.n-drawer.upload-queue-drawer .n-drawer-header { padding: 18px 20px 16px !important; }
.n-drawer.upload-queue-drawer .n-drawer-body-content-wrapper { padding: 16px 16px 12px !important; }
.n-drawer.upload-queue-drawer .n-base-close { border-radius: 10px; }
.n-drawer-container:has(> .upload-queue-drawer) .n-drawer-mask {
  background-color: rgba(10, 30, 20, .1);
  -webkit-backdrop-filter: blur(2px);
  backdrop-filter: blur(2px);
}
.upload-queue-drawer { z-index: 100000 !important; }
</style>
