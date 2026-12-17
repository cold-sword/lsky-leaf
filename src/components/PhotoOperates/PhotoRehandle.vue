<script setup lang="ts">
import { ref } from 'vue'
import { NButton, NPopconfirm, useMessage } from 'naive-ui'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { usePhotoStore } from '@/stores/photo'
import { useI18n } from 'vue-i18n'
import { postUserPhotosRehandle, getUserPhotosRehandleStatus } from '@/api'

const photoStore = usePhotoStore()
const message = useMessage()
const { t } = useI18n()
const loading = ref(false)

const MAX_REHANDLE = 100
const POLL_INTERVAL = 3000
const POLL_MAX_ATTEMPTS = 20

async function submit() {
  const ids = photoStore.selections.map((p: any) => p.id)
  if (ids.length === 0) return

  if (ids.length > MAX_REHANDLE) {
    message.warning(t('Rehandle limit exceeded', { max: MAX_REHANDLE }))
    return
  }

  loading.value = true
  try {
    const res = await postUserPhotosRehandle({ body: { ids } })
    const data = res.data as any
    const dispatchedIds: number[] = data?.data?.dispatched_ids ?? []
    const skipped = data?.data?.skipped ?? 0

    if (dispatchedIds.length > 0) {
      message.info(t('Rehandle dispatched', { count: dispatchedIds.length }))
      photoStore.unselectAll()
      pollForCompletion(dispatchedIds)
    }
    if (skipped > 0) {
      message.warning(t('Rehandle skipped', { count: skipped }))
    }
    if (dispatchedIds.length === 0 && skipped === 0) {
      message.warning(t('Operation failed'))
    }
  } catch (e: any) {
    const msg = e?.response?.data?.message || e?.message || t('Operation failed')
    message.error(msg)
  } finally {
    loading.value = false
  }
}

function pollForCompletion(dispatchedIds: number[]) {
  let attempts = 0

  const timer = setInterval(async () => {
    attempts++

    try {
      const res = await getUserPhotosRehandleStatus({ query: { 'ids[]': dispatchedIds } })
      const resData = res.data as any
      if (resData?.status === 'success' && resData?.data) {
        const pending: number[] = resData.data.pending ?? []
        if (pending.length === 0) {
          clearInterval(timer)
          message.success(t('Rehandle completed'))
          photoStore.resetPhotos(photoStore.queries)
          return
        }
      }
    } catch {
      // 忽略轮询错误，继续等待
    }

    if (attempts >= POLL_MAX_ATTEMPTS) {
      clearInterval(timer)
      photoStore.resetPhotos(photoStore.queries)
    }
  }, POLL_INTERVAL)
}
</script>

<template>
  <NPopconfirm
    placement="left-start"
    @positive-click="submit"
  >
    <template #trigger>
      <NButton quaternary circle size="small" type="warning" :title="$t('Reprocess')" :loading="loading">
        <template #icon>
          <FontAwesomeIcon icon="fa-solid fa-arrows-rotate" />
        </template>
      </NButton>
    </template>

    {{ $t('Are you sure you want to reprocess the selected {count} photos?', { count: photoStore.selections.length }) }}
  </NPopconfirm>
</template>
