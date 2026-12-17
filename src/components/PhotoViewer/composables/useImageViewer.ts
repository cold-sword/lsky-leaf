/**
 * 图片查看器核心逻辑 Composable
 */

import { ref, computed, onMounted, onUnmounted, nextTick, toRefs, type Ref, unref } from 'vue'
import type { PhotoItem } from '../types/photo'
import type { ComputedRef } from 'vue'

export function useImageViewer(
  photos: ComputedRef<readonly PhotoItem[]> | Ref<readonly PhotoItem[]>, 
  currentPhotoId: ComputedRef<string | number | undefined> | Ref<string | number | undefined>
) {
  // 图片状态
  const imageRef = ref<HTMLImageElement>()
  const containerRef = ref<HTMLDivElement>()
  const scale = ref(1)
  const translateX = ref(0)
  const translateY = ref(0)
  const isDragging = ref(false)
  const dragStart = ref({ x: 0, y: 0 })
  const imageLoaded = ref(false)
  
  // 触摸相关状态
  const touchStart = ref({ x: 0, y: 0, scale: 1 })
  const initialTouchDistance = ref(0)
  const lastTouchTime = ref(0)

  // 计算当前图片索引
  const currentIndex = computed(() => {
    const photoId = unref(currentPhotoId)
    if (!photoId) return 0
    const photosArray = unref(photos)
    const index = photosArray.findIndex(photo => photo.id === photoId)
    return index === -1 ? 0 : index
  })

  // 当前图片
  const currentPhoto = computed(() => {
    const photosArray = unref(photos)
    return photosArray[currentIndex.value] || photosArray[0]
  })

  // 导航方法
  function goToPrevious() {
    return Math.max(0, currentIndex.value - 1)
  }

  function goToNext() {
    const photosArray = unref(photos)
    return Math.min(photosArray.length - 1, currentIndex.value + 1)
  }

  // 重置图片状态
  function resetImageState() {
    scale.value = 1
    translateX.value = 0
    translateY.value = 0
    imageLoaded.value = false
  }

  // 缩放控制
  function zoomIn() {
    const newScale = Math.min(5, scale.value + 0.5)
    scale.value = newScale
  }

  function zoomOut() {
    const newScale = Math.max(0.1, scale.value - 0.5)
    scale.value = newScale
    
    if (newScale <= 1) {
      translateX.value = 0
      translateY.value = 0
    }
  }

  function resetZoom() {
    scale.value = 1
    translateX.value = 0
    translateY.value = 0
  }

  // 双击缩放
  function handleDoubleClick() {
    if (scale.value === 1) {
      scale.value = 2
    } else {
      resetZoom()
    }
  }

  // 滚轮缩放
  function handleWheel(event: WheelEvent) {
    event.preventDefault()
    const delta = event.deltaY > 0 ? -0.1 : 0.1
    const newScale = Math.max(0.1, Math.min(5, scale.value + delta))
    scale.value = newScale
    
    if (newScale <= 1) {
      translateX.value = 0
      translateY.value = 0
    }
  }

  // 拖拽开始
  function handleMouseDown(event: MouseEvent) {
    if (scale.value <= 1) return
    
    isDragging.value = true
    dragStart.value = {
      x: event.clientX - translateX.value,
      y: event.clientY - translateY.value
    }
    
    event.preventDefault()
  }

  // 拖拽中
  function handleMouseMove(event: MouseEvent) {
    if (!isDragging.value || scale.value <= 1) return
    
    translateX.value = event.clientX - dragStart.value.x
    translateY.value = event.clientY - dragStart.value.y
  }

  // 拖拽结束
  function handleMouseUp() {
    isDragging.value = false
  }

  // 图片加载完成
  function handleImageLoad() {
    imageLoaded.value = true
  }

  // 图片加载错误
  function handleImageError(error: Event) {
    imageLoaded.value = false
    console.error('图片加载失败:', error)
  }

  // 触摸事件处理
  function getTouchDistance(touches: TouchList): number {
    if (touches.length < 2) return 0
    const touch1 = touches[0]
    const touch2 = touches[1]
    return Math.sqrt(
      Math.pow(touch2.clientX - touch1.clientX, 2) + 
      Math.pow(touch2.clientY - touch1.clientY, 2)
    )
  }

  function handleTouchStart(event: TouchEvent) {
    const now = Date.now()
    const touches = event.touches

    if (touches.length === 1) {
      // 单指触摸 - 拖拽或双击
      const touch = touches[0]
      
      // 检测双击
      if (now - lastTouchTime.value < 300) {
        handleDoubleClick()
        return
      }
      lastTouchTime.value = now

      if (scale.value > 1) {
        isDragging.value = true
        dragStart.value = {
          x: touch.clientX - translateX.value,
          y: touch.clientY - translateY.value
        }
      }
    } else if (touches.length === 2) {
      // 双指触摸 - 缩放
      event.preventDefault()
      isDragging.value = false
      initialTouchDistance.value = getTouchDistance(touches)
      touchStart.value = {
        x: (touches[0].clientX + touches[1].clientX) / 2,
        y: (touches[0].clientY + touches[1].clientY) / 2,
        scale: scale.value
      }
    }
  }

  function handleTouchMove(event: TouchEvent) {
    const touches = event.touches

    if (touches.length === 1 && isDragging.value && scale.value > 1) {
      // 单指拖拽
      event.preventDefault()
      const touch = touches[0]
      translateX.value = touch.clientX - dragStart.value.x
      translateY.value = touch.clientY - dragStart.value.y
    } else if (touches.length === 2) {
      // 双指缩放
      event.preventDefault()
      const currentDistance = getTouchDistance(touches)
      if (initialTouchDistance.value > 0) {
        const scaleChange = currentDistance / initialTouchDistance.value
        const newScale = Math.max(0.5, Math.min(3, touchStart.value.scale * scaleChange))
        scale.value = newScale
        
        if (newScale <= 1) {
          translateX.value = 0
          translateY.value = 0
        }
      }
    }
  }

  function handleTouchEnd(event: TouchEvent) {
    if (event.touches.length === 0) {
      isDragging.value = false
    }
  }

  // 计算图片变换样式
  const imageTransform = computed(() => {
    return {
      transform: `translate(${translateX.value}px, ${translateY.value}px) scale(${scale.value})`,
      cursor: scale.value > 1 ? (isDragging.value ? 'grabbing' : 'grab') : 'default'
    }
  })

  // 全局事件监听
  onMounted(() => {
    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
  })

  onUnmounted(() => {
    document.removeEventListener('mousemove', handleMouseMove)
    document.removeEventListener('mouseup', handleMouseUp)
  })

  return {
    // Refs
    imageRef,
    containerRef,
    
    // State
    scale,
    translateX,
    translateY,
    isDragging,
    imageLoaded,
    
    // Computed
    currentIndex,
    currentPhoto,
    imageTransform,
    
    // Methods
    goToPrevious,
    goToNext,
    resetImageState,
    zoomIn,
    zoomOut,
    resetZoom,
    handleDoubleClick,
    handleWheel,
    handleMouseDown,
    handleImageLoad,
    handleImageError,
    
    // Touch Methods
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd
  }
}