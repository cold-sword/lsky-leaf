import { ref, onUnmounted } from 'vue'
import { client } from '@/api/client.gen'

export interface AiTaskItem {
  id: number
  photo_id: number
  type: 'enhance' | 'tagging' | 'description'
  new_photo: any | null
  replace: boolean
  status: 'pending' | 'processing' | 'completed' | 'failed'
  error: string | null
  prompt: string | null
  created_at: string
}

export function useAiEnhance() {
  const tasks = ref<AiTaskItem[]>([])
  const isSubmitting = ref(false)
  const isPolling = ref(false)
  let pollTimer: ReturnType<typeof setTimeout> | null = null

  function checkResponse(data: any): number[] {
    if (data?.status === 'error') {
      throw new Error(data?.message || 'AI task failed')
    }
    return data?.data?.task_ids ?? []
  }

  async function submitEnhanceTasks(photoIds: number[], prompt: string, replace: boolean, driverId?: number): Promise<number[]> {
    isSubmitting.value = true
    try {
      const response = await client.post({
        url: '/user/ai/enhance',
        body: { photo_ids: photoIds, prompt, replace, driver_id: driverId },
      })
      return checkResponse(response.data)
    } finally {
      isSubmitting.value = false
    }
  }

  async function submitTaggingTasks(photoIds: number[], driverId: number): Promise<number[]> {
    isSubmitting.value = true
    try {
      const response = await client.post({
        url: '/user/ai/tags',
        body: { photo_ids: photoIds, driver_id: driverId },
      })
      return checkResponse(response.data)
    } finally {
      isSubmitting.value = false
    }
  }

  async function submitDescriptionTasks(photoIds: number[], driverId: number): Promise<number[]> {
    isSubmitting.value = true
    try {
      const response = await client.post({
        url: '/user/ai/description',
        body: { photo_ids: photoIds, driver_id: driverId },
      })
      return checkResponse(response.data)
    } finally {
      isSubmitting.value = false
    }
  }

  async function fetchTaskStatuses(taskIds: number[]): Promise<AiTaskItem[]> {
    const response = await client.get({
      url: '/user/ai/tasks',
      query: { ids: taskIds.join(',') },
    })
    return (response.data as any)?.data ?? []
  }

  function startPolling(taskIds: number[], intervalMs = 3000) {
    isPolling.value = true
    tasks.value = taskIds.map(id => ({
      id,
      photo_id: 0,
      type: 'enhance' as AiTaskItem['type'],
      new_photo: null,
      replace: false,
      status: 'pending' as const,
      error: null,
      prompt: null,
      created_at: '',
    }))

    const poll = async () => {
      try {
        const results = await fetchTaskStatuses(taskIds)
        const changed = results.some((r, i) =>
          !tasks.value[i] || tasks.value[i].status !== r.status || tasks.value[i].error !== r.error
        )
        if (changed) {
          tasks.value = results
        }
        const allDone = results.every(t => t.status === 'completed' || t.status === 'failed')
        if (allDone) {
          if (!changed) tasks.value = results
          stopPolling()
          return
        }
      } catch (e) {
        console.error('Failed to poll AI tasks:', e)
      }
      pollTimer = setTimeout(poll, intervalMs)
    }

    poll()
  }

  function stopPolling() {
    isPolling.value = false
    if (pollTimer) {
      clearTimeout(pollTimer)
      pollTimer = null
    }
  }

  function reset() {
    stopPolling()
    tasks.value = []
    isSubmitting.value = false
  }

  onUnmounted(() => {
    stopPolling()
  })

  return {
    tasks,
    isSubmitting,
    isPolling,
    submitEnhanceTasks,
    submitTaggingTasks,
    submitDescriptionTasks,
    startPolling,
    stopPolling,
    reset,
  }
}
