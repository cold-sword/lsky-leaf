<template>
  <div class="uq-item" :class="`is-${file.status}`">
    <div class="flex items-start gap-3">
      <!-- 缩略图：上传中显示环形进度，完成/失败在角上显示状态 -->
      <div class="uq-thumb">
        <img
          v-if="file.thumbnail"
          :src="file.thumbnail"
          :alt="file.file.name"
          class="h-full w-full object-cover"
        />
        <NIcon v-else size="24" class="text-[#41d383]">
          <image-outline />
        </NIcon>
        <div v-if="file.status === 'uploading'" class="uq-thumb-progress">
          <svg viewBox="0 0 36 36" aria-hidden="true">
            <circle cx="18" cy="18" r="15" class="uq-ring-bg"/>
            <circle cx="18" cy="18" r="15" class="uq-ring" :style="{strokeDashoffset: String(94.25 * (1 - file.progress / 100))}"/>
          </svg>
          <span>{{ file.progress }}%</span>
        </div>
        <span v-else-if="file.status === 'success'" class="uq-thumb-badge is-ok"><NIcon size="12"><checkmark /></NIcon></span>
        <span v-else-if="file.status === 'error'" class="uq-thumb-badge is-err"><NIcon size="12"><close /></NIcon></span>
      </div>

      <!-- 文件信息 -->
      <div class="min-w-0 flex-1">
        <div class="truncate text-sm font-medium text-gray-800 dark:text-gray-100" :title="file.file.name">{{ file.file.name }}</div>
        <div class="mt-0.5 flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
          <span>{{ numberUtils.fileSize(file.file.size) }}</span>
          <span class="uq-status" :class="`is-${file.status}`">
            <template v-if="file.status === 'pending'"><NIcon size="12"><time-outline /></NIcon>{{ $t('Waiting for upload') }}</template>
            <template v-else-if="file.status === 'uploading'">{{ $t('Uploading') }}</template>
            <template v-else-if="file.status === 'success'">{{ $t('Upload Successful') }}</template>
            <template v-else>{{ $t('Upload Failed') }}</template>
          </span>
        </div>

        <!-- 上传进度 -->
        <div v-if="file.status === 'uploading'" class="uq-bar mt-2">
          <i :style="{width: `${file.progress}%`}"></i>
        </div>

        <!-- 错误信息：短的悬停查看，长的点击查看 -->
        <div v-else-if="file.status === 'error' && file.error" class="mt-1 truncate text-xs text-red-500">
          <NTooltip
            v-if="file.error.length <= 100"
            trigger="hover"
            placement="top"
            style="max-width: 300px;"
          >
            <template #trigger>
              <span class="cursor-help">{{ file.error }}</span>
            </template>
            <div class="tooltip-content">{{ file.error }}</div>
          </NTooltip>
          <span v-else class="cursor-pointer underline" @click="emit('show-error', file.error)">
            {{ file.error.substring(0, 50) + '...' }}
          </span>
        </div>
        <!-- 成功后：复制链接 / 嵌入代码 -->
        <div v-if="file.status === 'success'" class="mt-2 flex min-w-0 flex-wrap gap-1.5">
          <button type="button" class="uq-chip is-primary" @click.stop="emit('copy-url', file)">
            <NIcon size="14"><copy-outline /></NIcon>{{ $t('Copy URL') }}
          </button>
          <button type="button" class="uq-chip" @click.stop="emit('embed-codes', file)">
            <NIcon size="14"><code-outline /></NIcon>{{ $t('Embed Codes') }}
          </button>
        </div>
      </div>

      <!-- 操作按钮 -->
      <div class="uq-acts flex shrink-0 gap-0.5 self-start">
        <NButton quaternary circle size="small" class="uq-act" :title="$t('Edit')" :disabled="file.status === 'uploading'" @click="emit('edit', file)">
          <template #icon><NIcon><edit-outline /></NIcon></template>
        </NButton>
        <NButton
          quaternary circle size="small" class="uq-act" :title="$t('Settings')"
          :disabled="file.status === 'uploading' || (file.status === 'success' && !userStore.isLoggedIn)"
          @click="emit('settings', file)"
        >
          <template #icon><NIcon><settings-outline /></NIcon></template>
        </NButton>
        <NButton
          v-if="file.status === 'pending' || file.status === 'error'"
          quaternary circle size="small" class="uq-act is-go" :title="file.status === 'error' ? '重试' : $t('Upload')"
          @click="file.status === 'error' ? emit('retry', file) : emit('upload', file)"
        >
          <template #icon><NIcon><component :is="file.status === 'error' ? RefreshOutline : CloudUploadOutline"/></NIcon></template>
        </NButton>
        <NButton v-if="file.status === 'uploading'" quaternary circle size="small" class="uq-act is-warn" :title="$t('Cancel')" @click="emit('cancel', file)">
          <template #icon><NIcon><close-circle-outline /></NIcon></template>
        </NButton>
        <NButton quaternary circle size="small" class="uq-act is-danger" :title="$t('Delete')" :disabled="file.status === 'uploading'" @click="emit('remove', file)">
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
import { NButton, NIcon, NTooltip } from 'naive-ui'
import {
  ImageOutline,
  CloseCircleOutline,
  TrashOutline,
  CloudUploadOutline,
  RefreshOutline,
  PencilOutline as EditOutline,
  TimeOutline,
  SettingsOutline,
  CopyOutline,
  CodeOutline,
  Checkmark,
  Close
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
/* 玻璃卡片：与站点其余卡片一致，状态用左侧细色条区分 */
.uq-item {
  position: relative;
  margin-bottom: 12px;
  padding: 12px 10px 12px 14px;
  border-radius: 18px;
  border: 1px solid rgba(255, 255, 255, .8);
  background: linear-gradient(160deg, rgba(255, 255, 255, .78), rgba(255, 255, 255, .5));
  box-shadow: 0 10px 26px -18px rgba(16, 70, 40, .35), inset 0 1px 0 rgba(255, 255, 255, .8);
  transition: box-shadow .3s ease, transform .3s ease, border-color .3s ease;
  overflow: hidden;
}
.uq-item::before {
  content: none;
  position: absolute;
  left: 0;
  top: 14px;
  bottom: 14px;
  width: 3px;
  border-radius: 0 3px 3px 0;
  background: #c9d6cf;
  transition: background .3s ease;
}
.uq-item:not(.is-pending)::before { content: ""; }
.uq-item.is-uploading::before { background: linear-gradient(#7ee8ad, #1bb964); }
.uq-item.is-success::before { background: #1bb964; }
.uq-item.is-error::before { background: #ef4444; }
@media (hover: hover) {
  .uq-item:hover {
    transform: translateY(-2px);
    border-color: rgba(65, 211, 131, .35);
    box-shadow: 0 16px 32px -18px rgba(16, 70, 40, .45), inset 0 1px 0 rgba(255, 255, 255, .85);
  }
}
.dark .uq-item {
  border-color: rgba(255, 255, 255, .07);
  background: linear-gradient(160deg, rgba(34, 48, 41, .7), rgba(18, 26, 22, .55));
  box-shadow: 0 12px 28px -18px rgba(0, 0, 0, .7), inset 0 1px 0 rgba(255, 255, 255, .06);
}
.dark .uq-item::before { background: #3a4a42; }
.dark .uq-item.is-uploading::before { background: linear-gradient(#7ee8ad, #1bb964); }
.dark .uq-item.is-success::before { background: #41d383; }
.dark .uq-item.is-error::before { background: #f87171; }

.uq-thumb {
  position: relative;
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  border-radius: 14px;
  background: linear-gradient(150deg, rgba(126, 232, 173, .28), rgba(65, 211, 131, .12));
  box-shadow: inset 0 0 0 1px rgba(65, 211, 131, .18);
  overflow: hidden;
}
.uq-thumb-progress {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(8, 40, 22, .42);
  color: #fff;
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.uq-thumb-progress svg {
  position: absolute;
  inset: 6px;
  width: calc(100% - 12px);
  height: calc(100% - 12px);
  transform: rotate(-90deg);
}
.uq-ring-bg, .uq-ring { fill: none; stroke-width: 3; }
.uq-ring-bg { stroke: rgba(255, 255, 255, .25); }
.uq-ring { stroke: #7ee8ad; stroke-linecap: round; stroke-dasharray: 94.25; transition: stroke-dashoffset .3s ease; }
.uq-thumb-badge {
  position: absolute;
  right: 4px;
  bottom: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  color: #fff;
  box-shadow: 0 0 0 2px rgba(255, 255, 255, .9);
}
.uq-thumb-badge.is-ok { background: #1bb964; }
.uq-thumb-badge.is-err { background: #ef4444; }

.uq-status {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 1px 8px;
  border-radius: 999px;
  font-size: 11px;
  line-height: 18px;
  background: rgba(120, 140, 130, .12);
  color: #6b7c73;
}
.uq-status.is-uploading { background: rgba(65, 211, 131, .14); color: #10994f; }
.uq-status.is-success { background: rgba(27, 185, 100, .14); color: #10994f; }
.uq-status.is-error { background: rgba(239, 68, 68, .12); color: #dc2626; }
.dark .uq-status { background: rgba(255, 255, 255, .06); color: #9fb3a8; }
.dark .uq-status.is-uploading, .dark .uq-status.is-success { background: rgba(65, 211, 131, .14); color: #7ee8ad; }
.dark .uq-status.is-error { background: rgba(248, 113, 113, .14); color: #fca5a5; }

/* 进度条：绿色渐变 + 流光 */
.uq-bar {
  position: relative;
  height: 5px;
  border-radius: 999px;
  background: rgba(65, 211, 131, .15);
  overflow: hidden;
}
.uq-bar i {
  position: absolute;
  inset: 0 auto 0 0;
  border-radius: inherit;
  background: linear-gradient(90deg, #7ee8ad, #1bb964);
  transition: width .3s ease;
}
.uq-bar i::after {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, rgba(255, 255, 255, 0), rgba(255, 255, 255, .6), rgba(255, 255, 255, 0));
  animation: uq-shine 1.3s linear infinite;
}
@keyframes uq-shine { from { transform: translateX(-100%); } to { transform: translateX(100%); } }

/* 成功后的快捷操作 */
.uq-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 28px;
  padding: 0 10px;
  border-radius: 999px;
  font-size: 12px;
  white-space: nowrap;
  color: #2f4a3c;
  background: rgba(255, 255, 255, .7);
  box-shadow: inset 0 0 0 1px rgba(65, 211, 131, .25);
  transition: background .2s ease, color .2s ease, transform .2s ease;
}
.uq-chip:hover { background: #fff; color: #10994f; transform: translateY(-1px); }
.uq-chip.is-primary { color: #fff; background: linear-gradient(135deg, #34d399, #10994f); box-shadow: 0 6px 14px -8px rgba(16, 153, 79, .8); }
.uq-chip.is-primary:hover { color: #fff; background: linear-gradient(135deg, #41d383, #13a557); }
.dark .uq-chip { color: #cfe3d8; background: rgba(255, 255, 255, .06); box-shadow: inset 0 0 0 1px rgba(126, 232, 173, .2); }
.dark .uq-chip:hover { background: rgba(255, 255, 255, .1); color: #7ee8ad; }
.dark .uq-chip.is-primary { color: #052e16; background: linear-gradient(135deg, #7ee8ad, #41d383); }

.uq-act { --n-text-color: #6b7c73 !important; }
.uq-act:not(.n-button--disabled):hover { --n-text-color-hover: #10994f !important; --n-color-hover: rgba(65, 211, 131, .12) !important; }
.uq-act.is-go { --n-text-color: #10994f !important; }
.uq-act.is-warn:not(.n-button--disabled):hover { --n-text-color-hover: #d97706 !important; --n-color-hover: rgba(245, 158, 11, .12) !important; }
.uq-act.is-danger:not(.n-button--disabled):hover { --n-text-color-hover: #dc2626 !important; --n-color-hover: rgba(239, 68, 68, .1) !important; }
.dark .uq-act { --n-text-color: #9fb3a8 !important; }
.dark .uq-act.is-go { --n-text-color: #7ee8ad !important; }

@media (max-width: 480px) {
  .uq-acts { flex-wrap: wrap; justify-content: flex-end; width: 60px; }
}

:deep(.tooltip-content) {
  white-space: pre-wrap;
  word-break: break-all;
  font-size: 12px;
  line-height: 1.5;
  text-align: left;
}

@media (prefers-reduced-motion: reduce) {
  .uq-bar i::after { animation: none; }
  .uq-item { transition: none; }
}
</style>
