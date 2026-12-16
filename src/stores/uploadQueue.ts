import { defineStore } from 'pinia'
import { ref } from 'vue'
import axios, { type CancelTokenSource } from 'axios'

// 上传文件类型定义
export interface UploadFile {
  id: string
  file: File
  objectUrl: string
  thumbnail: string | null
  status: 'pending' | 'uploading' | 'success' | 'error'
  progress: number
  error: string | null
  response: any | null
  formData?: Record<string, any>
}

/**
 * 上传组件绑定：由上传组件提供请求参数和事件回调
 */
export interface UploaderBinding {
  endpoint: () => string
  headers: () => Record<string, any>
  concurrency: () => number
  buildFormData: (file: UploadFile) => FormData
  onProgress: (file: UploadFile, progress: number) => void
  onSuccess: (file: UploadFile, response: any) => void
  onError: (file: UploadFile, error: string) => void
}

export const useUploadQueueStore = defineStore('uploadQueue', () => {
  // 状态
  const fileQueue = ref<UploadFile[]>([])
  const showQueue = ref(false)

  // 上传运行时状态，不需要响应式。放在 store 中而不是组件中，组件随路由切换重新挂载后仍能控制进行中的上传
  // 进行中的请求的取消令牌
  const cancelSources = new Map<string, CancelTokenSource>()
  // 用户取消的文件，批量上传补位时跳过，用户手动上传或点击全部上传时才会再次上传
  const skippedIds = new Set<string>()
  // 用户手动上传（含失败重试）时已达到并发上限，等待空闲名额的文件，按点击顺序上传
  const manualQueue: string[] = []
  // 发起手动上传的上传组件，等待中的文件开始上传时使用它的配置；等待队列为空时为 null
  let manualBinding: UploaderBinding | null = null
  // 最近挂载的上传组件，接收上传事件
  let currentBinding: UploaderBinding | null = null
  // 发起批量上传的上传组件，批量上传补位时使用它的配置；不为 null 表示处于批量上传中
  let batchBinding: UploaderBinding | null = null

  // 计算属性
  const hasFiles = () => fileQueue.value.length > 0
  const isUploading = () => fileQueue.value.some(file => file.status === 'uploading')
  const uploadingCount = () => fileQueue.value.filter(file => file.status === 'uploading').length
  const overallProgress = () => {
    const uploadingFiles = fileQueue.value.filter(file => file.status === 'uploading')
    if (uploadingFiles.length === 0) return 0

    // 计算所有上传中文件的平均进度
    const totalProgress = uploadingFiles.reduce((sum, file) => sum + file.progress, 0)
    return Math.round(totalProgress / uploadingFiles.length)
  }

  // 方法
  function addFiles(files: UploadFile[]) {
    // 新文件添加到队列前面，保持最新选择的在前
    fileQueue.value.unshift(...files)
  }

  function removeFile(id: string) {
    const index = fileQueue.value.findIndex(file => file.id === id)
    if (index !== -1) {
      fileQueue.value.splice(index, 1)
    }
    skippedIds.delete(id)
    removeFromManualQueue(id)
  }

  function updateFileStatus(id: string, status: UploadFile['status'], progress: number, error: string | null = null, response: any | null = null) {
    const file = fileQueue.value.find(file => file.id === id)
    if (file) {
      file.status = status
      file.progress = progress
      // 错误信息只在失败状态下有意义，切换到其他状态时清除旧的错误信息
      if (status !== 'error') {
        file.error = null
      } else if (error !== null) {
        file.error = error
      }
      if (response !== null) file.response = response
    }
  }

  function updateFileFormData(id: string, formData: Record<string, any>) {
    const file = fileQueue.value.find(file => file.id === id)
    if (file) {
      file.formData = formData
    }
  }

  function updateFileThumbnail(id: string, thumbnail: string | null) {
    // 通过响应式代理写入即可触发视图更新，不需要替换数组元素
    const file = fileQueue.value.find(file => file.id === id)
    if (file) {
      file.thumbnail = thumbnail
    }
  }

  function clearQueue() {
    // 只清空已完成或失败的文件
    fileQueue.value = fileQueue.value.filter(file => file.status === 'uploading' || file.status === 'pending')
  }

  function toggleQueue() {
    showQueue.value = !showQueue.value
  }

  function setShowQueue(show: boolean) {
    showQueue.value = show
  }

  // ===== 上传执行与调度 =====

  /**
   * 绑定上传组件，之后的上传事件都交给它处理
   */
  function bindUploader(binding: UploaderBinding) {
    currentBinding = binding
  }

  /**
   * 上传组件卸载时解除绑定，避免已卸载的组件一直被引用
   */
  function unbindUploader(binding: UploaderBinding) {
    if (currentBinding === binding) {
      currentBinding = null
    }
  }

  /**
   * 释放请求的取消令牌，令牌已被新的请求替换时不处理
   */
  function releaseCancelSource(id: string, source: CancelTokenSource) {
    if (cancelSources.get(id) === source) {
      cancelSources.delete(id)
    }
  }

  /**
   * 取消文件进行中的上传请求，不改变文件状态
   */
  function abortRequest(id: string, reason: string) {
    const source = cancelSources.get(id)
    if (source) {
      source.cancel(reason)
      cancelSources.delete(id)
    }
  }

  /**
   * 上传组件配置的并发上限，至少为 1
   */
  function concurrencyOf(binding: UploaderBinding): number {
    return Math.max(1, Number(binding.concurrency()) || 1)
  }

  function removeFromManualQueue(id: string) {
    const index = manualQueue.indexOf(id)
    if (index !== -1) {
      manualQueue.splice(index, 1)
    }
    if (manualQueue.length === 0) {
      manualBinding = null
    }
  }

  /**
   * 用户手动上传单个文件（含失败重试）：未达到并发上限时立即开始，否则等待空闲名额后再上传
   *
   * @param binding 提供请求参数的上传组件
   */
  function requestUpload(id: string, binding: UploaderBinding) {
    const file = fileQueue.value.find(file => file.id === id)
    if (!file || file.status === 'uploading') return

    if (uploadingCount() < concurrencyOf(binding)) {
      startUpload(file, binding)
      return
    }

    // 手动上传被取消过的文件后，它重新回到正常的调度中
    skippedIds.delete(id)
    manualBinding = binding
    if (!manualQueue.includes(id)) {
      manualQueue.push(id)
    }
  }

  /**
   * 上传单个文件，调用前需确认未超过并发上限
   *
   * @param binding 提供请求参数的上传组件
   */
  function startUpload(file: UploadFile, binding: UploaderBinding) {
    if (file.status === 'uploading') return

    const id = file.id

    // 被取消过或等待名额的文件开始上传后，回到正常的调度中
    skippedIds.delete(id)
    removeFromManualQueue(id)

    updateFileStatus(id, 'uploading', 0, null)

    const formData = binding.buildFormData(file)

    const source = axios.CancelToken.source()
    cancelSources.set(id, source)

    // 事件交给最近挂载的上传组件，发起上传的组件可能已经卸载
    const events = () => currentBinding || binding

    axios.post(binding.endpoint(), formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
        ...binding.headers()
      },
      cancelToken: source.token,
      onUploadProgress: (progressEvent) => {
        // 请求已取消，忽略取消前遗留的进度事件，避免状态被改回上传中
        if (cancelSources.get(id) !== source) return

        if (progressEvent.total) {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total)
          // 请求未取消时文件仍在队列中且处于上传中，直接更新进度，不必查找队列
          file.progress = percentCompleted
          events().onProgress(file, percentCompleted)
        }
      }
    })
    .then(response => {
      const responseData = response.data

      // 检查响应体中的status字段，而不仅仅依赖HTTP状态码
      if (responseData.status === 'error') {
        // 后端返回错误状态，作为失败处理
        const errorMessage = responseData.message || '上传失败'
        updateFileStatus(id, 'error', 0, errorMessage)
        events().onError(file, errorMessage)
      } else {
        // 成功状态
        updateFileStatus(id, 'success', 100, null, responseData)
        events().onSuccess(file, responseData)
      }

      releaseCancelSource(id, source)

      // 释放了并发名额，上传等待中的文件
      fillQueue()
    })
    .catch(error => {
      releaseCancelSource(id, source)

      if (axios.isCancel(error)) {
        // 已经开始了新的上传请求时，不改动它的状态
        if (!cancelSources.has(id)) {
          updateFileStatus(id, 'pending', 0, null)
        }
        return
      }

      let errorMessage = '上传失败'
      if (error.response) {
        const responseData = error.response.data
        if (responseData.message) {
          errorMessage = responseData.message
        } else if (responseData.data && responseData.data.errors) {
          const firstErrorKey = Object.keys(responseData.data.errors)[0]
          const firstError = responseData.data.errors[firstErrorKey]
          errorMessage = Array.isArray(firstError) ? firstError[0] : firstError
        }
      } else if (error.message) {
        errorMessage = error.message
      }

      updateFileStatus(id, 'error', 0, errorMessage)
      events().onError(file, errorMessage)

      // 释放了并发名额，上传等待中的文件
      fillQueue()
    })
  }

  /**
   * 补位上传：先上传用户手动请求、等待名额的文件，批量上传中再上传其他待上传文件，上传中的数量不超过并发上限
   */
  function fillQueue() {
    let uploading = uploadingCount()

    // 等待队列不为空时 manualBinding 一定有值
    while (manualQueue.length > 0 && uploading < concurrencyOf(manualBinding!)) {
      const binding = manualBinding!
      const id = manualQueue[0]
      removeFromManualQueue(id)

      const file = fileQueue.value.find(file => file.id === id)
      if (!file || file.status !== 'pending') continue

      startUpload(file, binding)
      uploading++
    }

    if (!batchBinding) return

    const concurrency = concurrencyOf(batchBinding)

    while (uploading < concurrency) {
      const next = fileQueue.value.find(file => file.status === 'pending' && !skippedIds.has(file.id))
      if (!next) break

      startUpload(next, batchBinding)
      uploading++
    }

    // 没有上传中和待上传的文件，批量上传结束
    if (uploading === 0) {
      batchBinding = null
    }
  }

  /**
   * 开始批量上传
   *
   * @param includeSkipped 是否包含用户取消过的文件
   * @return 是否有待上传的文件
   */
  function uploadAll(binding: UploaderBinding, includeSkipped: boolean): boolean {
    if (includeSkipped) {
      skippedIds.clear()
    }

    const hasPending = fileQueue.value.some(file => file.status === 'pending' && !skippedIds.has(file.id))
    if (!hasPending) return false

    batchBinding = binding
    fillQueue()

    return true
  }

  /**
   * 用户取消单个文件的上传，文件恢复为待上传，批量上传中会补位上传其他文件
   */
  function cancelUpload(id: string) {
    abortRequest(id, '用户取消上传')

    updateFileStatus(id, 'pending', 0, null)
    skippedIds.add(id)
    removeFromManualQueue(id)

    fillQueue()
  }

  /**
   * 用户取消所有上传，结束批量上传
   */
  function cancelAllUploads() {
    batchBinding = null
    // 等待名额的手动上传也一并取消
    manualQueue.splice(0)
    manualBinding = null

    cancelSources.forEach(source => source.cancel('用户取消所有上传'))
    cancelSources.clear()

    fileQueue.value.forEach(file => {
      if (file.status === 'uploading') {
        updateFileStatus(file.id, 'pending', 0, null)
        skippedIds.add(file.id)
      }
    })
  }

  /**
   * 替换队列中的文件（例如图片编辑后），中止旧文件进行中的上传，替换后的文件按正常调度上传
   */
  function replaceFile(id: string, next: UploadFile) {
    const index = fileQueue.value.findIndex(file => file.id === id)
    if (index === -1) return

    const wasUploading = fileQueue.value[index].status === 'uploading'
    abortRequest(id, '文件已重新编辑')

    fileQueue.value[index] = next
    // 之前的取消记录不再适用于新文件
    skippedIds.delete(next.id)

    // 中止上传释放了并发名额，继续补位
    if (wasUploading) {
      fillQueue()
    }
  }

  return {
    fileQueue,
    showQueue,
    hasFiles,
    isUploading,
    uploadingCount,
    overallProgress,
    addFiles,
    removeFile,
    updateFileStatus,
    updateFileFormData,
    updateFileThumbnail,
    clearQueue,
    toggleQueue,
    setShowQueue,
    bindUploader,
    unbindUploader,
    requestUpload,
    uploadAll,
    cancelUpload,
    cancelAllUploads,
    replaceFile
  }
})
