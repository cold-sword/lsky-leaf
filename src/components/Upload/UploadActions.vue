<template>
  <div class="flex justify-between mb-4">
    <div class="space-x-2">
      <NTooltip placement="bottom" trigger="hover">
        <template #trigger>
          <NButton 
            type="default" 
            size="small" 
            @click="$emit('select-files')"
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
            type="default" 
            size="small" 
            @click="$emit('toggle-remote-download')"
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
            @click="$emit('upload-all')"
          >
            <template #icon>
              <NIcon><cloud-upload-outline /></NIcon>
            </template>
          </NButton>
        </template>
        {{ $t('All Upload') }}
      </NTooltip>
      
      <NTooltip placement="bottom" trigger="hover">
        <template #trigger>
          <NButton 
            type="error" 
            size="small" 
            :disabled="!hasFiles" 
            @click="$emit('remove-all')"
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
            size="small" 
            :disabled="!isUploading" 
            @click="$emit('cancel-all-uploads')"
          >
            <template #icon>
              <NIcon><close-circle-outline /></NIcon>
            </template>
          </NButton>
        </template>
        {{ $t('All Cancel') }}
      </NTooltip>
      
      <NTooltip placement="bottom" trigger="hover">
        <template #trigger>
          <NButton 
            type="default" 
            size="small" 
            :disabled="!hasUploadedFiles" 
            @click="$emit('show-embed-form')"
          >
            <template #icon>
              <NIcon><code-outline /></NIcon>
            </template>
          </NButton>
        </template>
        {{ $t('Embed Code') }}
      </NTooltip>
    </div>

    <div>
      <NTooltip placement="bottom" trigger="hover">
        <template #trigger>
          <NButton 
            type="default" 
            size="small" 
            @click="$emit('open-global-form')"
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
</template>

<script lang="ts" setup>
import { 
  NButton, 
  NIcon, 
  NTooltip 
} from 'naive-ui'
import { 
  FolderOutline, 
  DownloadOutline, 
  CloudUploadOutline, 
  TrashOutline, 
  CloseCircleOutline, 
  CodeOutline, 
  SettingsOutline 
} from '@vicons/ionicons5'

defineProps<{
  hasFiles: boolean
  isUploading: boolean
  hasUploadedFiles: boolean
}>()

defineEmits<{
  'select-files': []
  'toggle-remote-download': []
  'upload-all': []
  'remove-all': []
  'cancel-all-uploads': []
  'show-embed-form': []
  'open-global-form': []
}>()
</script>