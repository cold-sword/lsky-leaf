<template>
  <!-- 全局设置表单 -->
  <NModal 
    v-model:show="globalFormVisible"
    preset="dialog"
    title="全局设置"
    positive-text="确认"
    negative-text="取消"
    @positive-click="emit('confirm-global-form')"
    @negative-click="globalFormVisible = false"
  >
    <NForm ref="formRef" :model="globalForm" :rules="formRules" label-placement="left" label-width="80">
      <NFormItem label="存储策略" path="storage_id">
        <NSelect 
          v-model:value="globalForm.storage_id"
          :options="storageOptions"
          placeholder="请选择存储策略"
        />
      </NFormItem>
      
      <NFormItem label="相册" path="album_id">
        <NSelect 
          v-model:value="globalForm.album_id"
          :options="albumOptions"
          placeholder="请选择相册"
          clearable
        />
      </NFormItem>
    </NForm>
  </NModal>

  <!-- 单文件设置表单 -->
  <NModal 
    v-model:show="fileFormVisible"
    preset="dialog"
    title="文件设置"
    positive-text="确认"
    negative-text="取消"
    @positive-click="emit('confirm-file-form')"
    @negative-click="fileFormVisible = false"
  >
    <NForm ref="fileFormRef" :model="fileForm" :rules="formRules" label-placement="left" label-width="80">
      <NFormItem label="名称" path="name">
        <NInput v-model:value="fileForm.name" placeholder="图片名称" />
      </NFormItem>
      
      <NFormItem label="存储策略" path="storage_id">
        <NSelect 
          v-model:value="fileForm.storage_id"
          :options="storageOptions"
          placeholder="请选择存储策略"
        />
      </NFormItem>
      
      <NFormItem label="相册" path="album_id">
        <NSelect 
          v-model:value="fileForm.album_id"
          :options="albumOptions"
          placeholder="请选择相册"
          clearable
        />
      </NFormItem>

      <NFormItem label="描述" path="description">
        <NInput 
          v-model:value="fileForm.description"
          type="textarea"
          placeholder="图片描述"
          :rows="3"
        />
      </NFormItem>
    </NForm>
  </NModal>

  <!-- 嵌入代码弹窗 -->
  <NModal 
    v-model:show="embedCodesVisible"
    preset="dialog"
    title="获取嵌入代码"
    negative-text="关闭"
    :show-icon="false"
    @negative-click="embedCodesVisible = false"
  >
    <div v-if="currentEmbedFile" class="space-y-4">
      <div v-for="codeType in embedCodeTypes" :key="codeType.type" class="space-y-2">
        <div class="flex items-center justify-between">
          <span class="text-sm font-medium">{{ codeType.label }}</span>
          <NButton 
            size="small" 
            type="primary"
            @click="copyText(getEmbedCode(codeType.type))"
          >
            复制
          </NButton>
        </div>
        <NInput
          :value="getEmbedCode(codeType.type)"
          readonly
          type="textarea"
          :rows="2"
          class="font-mono text-xs"
        />
      </div>
    </div>
  </NModal>

  <!-- 错误详情弹窗 -->
  <NModal 
    v-model:show="errorModalVisible"
    preset="dialog"
    title="错误详情"
    negative-text="关闭"
    :show-icon="false"
    @negative-click="errorModalVisible = false"
  >
    <div class="text-sm text-red-600 whitespace-pre-wrap">{{ currentErrorMessage }}</div>
  </NModal>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { 
  NModal, 
  NForm, 
  NFormItem, 
  NInput, 
  NSelect, 
  NButton,
  type FormInst,
  type FormRules
} from 'naive-ui'
import type { UploadFile } from '@/stores/uploadQueue'

const props = defineProps<{
  globalFormVisible: boolean
  fileFormVisible: boolean
  embedCodesVisible: boolean
  errorModalVisible: boolean
  globalForm: any
  fileForm: any
  currentEmbedFile: UploadFile | null
  currentErrorMessage: string
  storages: any[]
  albums: any[]
  formRef: FormInst | null
  fileFormRef: FormInst | null
}>()

const emit = defineEmits<{
  'update:globalFormVisible': [value: boolean]
  'update:fileFormVisible': [value: boolean]
  'update:embedCodesVisible': [value: boolean]
  'update:errorModalVisible': [value: boolean]
  'confirm-global-form': []
  'confirm-file-form': []
}>()

const globalFormVisible = computed({
  get: () => props.globalFormVisible,
  set: (value) => emit('update:globalFormVisible', value)
})

const fileFormVisible = computed({
  get: () => props.fileFormVisible,
  set: (value) => emit('update:fileFormVisible', value)
})

const embedCodesVisible = computed({
  get: () => props.embedCodesVisible,
  set: (value) => emit('update:embedCodesVisible', value)
})

const errorModalVisible = computed({
  get: () => props.errorModalVisible,
  set: (value) => emit('update:errorModalVisible', value)
})

const storageOptions = computed(() => {
  return props.storages.map(storage => ({
    label: storage.name,
    value: storage.id
  }))
})

const albumOptions = computed(() => {
  return props.albums.map((album: any) => ({
    label: album.name,
    value: album.id
  }))
})


const embedCodeTypes = [
  { type: 'url', label: 'URL' },
  { type: 'html', label: 'HTML' },
  { type: 'markdown', label: 'Markdown' },
  { type: 'bbcode', label: 'BBCode' }
]

const formRules: FormRules = {
  storage_id: [
    { required: true, message: '请选择存储策略', trigger: 'blur' }
  ]
}

function getEmbedCode(type: string): string {
  if (!props.currentEmbedFile) return ''
  
  const url = props.currentEmbedFile.response.data.public_url
  const name = props.currentEmbedFile.response.data.name || props.currentEmbedFile.file.name
  
  switch (type) {
    case 'url':
      return url
    case 'html':
      return `<img src="${url}" alt="${name}" />`
    case 'markdown':
      return `![${name}](${url})`
    case 'bbcode':
      return `[img]${url}[/img]`
    default:
      return url
  }
}

function copyText(text: string) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).catch(() => {
      fallbackCopyTextToClipboard(text)
    })
  } else {
    fallbackCopyTextToClipboard(text)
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
    document.execCommand('copy')
  } catch (err) {
    // Copy failed, but no need to log
  } finally {
    document.body.removeChild(textArea)
  }
}
</script>