<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { NModal, NInput, NRadioGroup, NRadio, NButton, NTag, NSpace, NSelect, useMessage } from 'naive-ui'
import { usePhotoStore } from '@/stores/photo'
import { useAiEnhance } from '@/composables/useAiEnhance'
import { useAiDrivers } from '@/composables/useAiDrivers'
import { useI18n } from 'vue-i18n'
import { useAiTaskStatus } from '@/composables/useAiTaskStatus'

const photoStore = usePhotoStore()
const { t } = useI18n()
const message = useMessage()
const { tasks, isSubmitting, isPolling, submitEnhanceTasks, startPolling, reset } = useAiEnhance()
const { fetchDrivers, driversWithCapability } = useAiDrivers()
const { statusType, statusLabel } = useAiTaskStatus()

const prompt = ref('')
const replace = ref(false)
const driverId = ref<number | null>(null)
const submitted = ref(false)

const show = computed({
  get: () => photoStore.aiEnhanceModalActive,
  set: (val: boolean) => photoStore.setAiEnhanceModalActive(val),
})

const selectedCount = computed(() => photoStore.selections.length)

const allDone = computed(() =>
  tasks.value.length > 0 && tasks.value.every(t => t.status === 'completed' || t.status === 'failed')
)

const failedTasks = computed(() => tasks.value.filter(t => t.status === 'failed'))

const availableDrivers = computed(() =>
  driversWithCapability('image_enhance').map(d => ({ label: d.name, value: d.id }))
)

async function handleSubmit() {
  if (!prompt.value.trim() || !driverId.value) return

  const photoIds = photoStore.selections.map((p: any) => p.id)
  try {
    const taskIds = await submitEnhanceTasks(photoIds, prompt.value.trim(), replace.value, driverId.value)
    if (taskIds.length > 0) {
      submitted.value = true
      message.success(t('AI enhance submitted'))
      startPolling(taskIds)
    }
  } catch (e: any) {
    message.error(e?.response?.data?.message || e?.message || t('AI enhance failed'))
  }
}

function handleClose() {
  show.value = false
  if (submitted.value) {
    photoStore.resetPhotos(photoStore.queries)
  }
  prompt.value = ''
  replace.value = false
  driverId.value = null
  submitted.value = false
  reset()
}

watch(show, (val) => {
  if (!val) {
    handleClose()
  } else {
    fetchDrivers().then(() => {
      const drivers = driversWithCapability('image_enhance')
      if (drivers.length === 1) {
        driverId.value = drivers[0].id
      }
    })
  }
})
</script>

<template>
  <NModal
    :show="show"
    preset="card"
    :title="t('AI Enhance')"
    :style="{ width: '500px' }"
    :mask-closable="!isPolling"
    :closable="!isPolling"
    @update:show="(val: boolean) => { if (!val) handleClose() }"
  >
    <!-- 提交表单 -->
    <template v-if="!submitted">
      <div class="space-y-4">
        <p class="text-sm text-gray-500 dark:text-gray-400">
          {{ t('Will AI enhance {count} image(s)', { count: selectedCount }) }}
        </p>

        <NSelect
          v-if="availableDrivers.length > 1"
          v-model:value="driverId"
          :options="availableDrivers"
          :placeholder="t('Select AI driver')"
        />

        <NInput
          v-model:value="prompt"
          type="textarea"
          :placeholder="t('Describe the effect you want...')"
          :rows="4"
          :maxlength="1000"
          show-count
        />

        <NRadioGroup v-model:value="replace" name="replace-mode">
          <NSpace>
            <NRadio :value="false">{{ t('Create new image') }}</NRadio>
            <NRadio :value="true">{{ t('Replace original') }}</NRadio>
          </NSpace>
        </NRadioGroup>

        <NButton
          type="primary"
          block
          :loading="isSubmitting"
          :disabled="!prompt.trim() || selectedCount === 0 || !driverId"
          @click="handleSubmit"
        >
          {{ t('Submit') }}
        </NButton>
      </div>
    </template>

    <!-- 进度列表 -->
    <template v-else>
      <div class="space-y-3">
        <div
          v-for="task in tasks"
          :key="task.id"
          class="flex items-center justify-between p-2 rounded bg-gray-50 dark:bg-gray-800"
        >
          <span class="text-sm truncate flex-1 mr-2">
            #{{ task.photo_id }}
          </span>
          <NTag :type="statusType(task.status)" size="small">
            {{ statusLabel(task.status) }}
          </NTag>
        </div>

        <div v-if="failedTasks.length > 0" class="space-y-1">
          <div
            v-for="task in failedTasks"
            :key="'err-' + task.id"
            class="text-xs text-red-500"
          >
            #{{ task.photo_id }}: {{ task.error }}
          </div>
        </div>

        <NButton
          v-if="allDone"
          type="primary"
          block
          @click="handleClose"
        >
          {{ t('Close and refresh') }}
        </NButton>
      </div>
    </template>
  </NModal>
</template>
