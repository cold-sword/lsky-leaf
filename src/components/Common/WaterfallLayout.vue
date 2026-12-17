<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick, watch, computed, type PropType } from 'vue'

interface WaterfallItem {
  id: string | number
  width?: number
  height?: number
  [key: string]: any
}

const props = defineProps({
  items: {
    type: Array as PropType<WaterfallItem[]>,
    required: true,
    default: () => []
  },
  columnWidth: {
    type: Number,
    default: 250
  },
  gap: {
    type: Number,
    default: 8
  },
  loading: {
    type: Boolean,
    default: false
  },
  showLoadMore: {
    type: Boolean,
    default: true
  }
})

const containerRef = ref<HTMLElement>()
const columnCount = ref(1)
const columnHeights = ref<number[]>([])
const itemPositions = ref<{left: number, top: number, width: number}[]>([])
const itemVisible = ref<boolean[]>([])
const animationTimeouts = ref<ReturnType<typeof setTimeout>[]>([])

const calculateColumnCount = () => {
  if (!containerRef.value) return 1
  
  const containerWidth = containerRef.value.clientWidth
  const count = Math.floor(containerWidth / (props.columnWidth + props.gap))
  return Math.min(Math.max(1, count), 6)
}

const calculateItemPositions = () => {
  if (!containerRef.value || props.items.length === 0) {
    itemPositions.value = []
    columnHeights.value = []
    itemVisible.value = []
    clearAnimationTimeouts()
    return
  }

  const columns = columnCount.value
  const containerWidth = containerRef.value.clientWidth
  
  if (containerWidth <= 0) return
  
  const totalGap = (columns - 1) * props.gap
  const availableWidth = containerWidth - totalGap
  const itemWidth = Math.max(100, availableWidth / columns)

  columnHeights.value = new Array(columns).fill(0)
  itemPositions.value = new Array(props.items.length)
  
  const previousVisibleCount = itemVisible.value.length
  itemVisible.value = new Array(props.items.length).fill(false)
  
  for (let i = 0; i < Math.min(previousVisibleCount, props.items.length); i++) {
    itemVisible.value[i] = true
  }

  props.items.forEach((item, index) => {
    const shortestColumnIndex = columnHeights.value.indexOf(Math.min(...columnHeights.value))
    const left = shortestColumnIndex * (itemWidth + props.gap)
    const top = columnHeights.value[shortestColumnIndex]
    
    let itemHeight = 200
    if (item.width && item.height && item.width > 0) {
      const aspectRatio = item.height / item.width
      itemHeight = aspectRatio * itemWidth
        itemHeight = Math.max(100, Math.min(itemHeight, 600))
    }

    itemPositions.value[index] = { left, top, width: itemWidth }
    columnHeights.value[shortestColumnIndex] += itemHeight + props.gap
  })
  
  measuredHeight.value = 0
  animateNewItems(previousVisibleCount)

  // 渲染后测量实际高度来修正容器高度
  nextTick(() => {
    setTimeout(measureActualHeight, 100)
  })
}

const clearAnimationTimeouts = () => {
  animationTimeouts.value.forEach((timeout: ReturnType<typeof setTimeout>) => clearTimeout(timeout))
  animationTimeouts.value = []
}

const animateNewItems = (startIndex: number) => {
  clearAnimationTimeouts()
  
  for (let i = startIndex; i < props.items.length; i++) {
    const delay = (i - startIndex) * 100
    const timeout = setTimeout(() => {
      if (i < itemVisible.value.length) {
        itemVisible.value[i] = true
      }
    }, delay)
    animationTimeouts.value.push(timeout)
  }
}

const measuredHeight = ref(0)

const estimatedHeight = computed(() => {
  if (columnHeights.value.length === 0) return 0
  return Math.max(...columnHeights.value)
})

const containerHeight = computed(() => {
  return Math.max(measuredHeight.value, estimatedHeight.value)
})

const measureActualHeight = () => {
  if (!containerRef.value) return
  const children = containerRef.value.children
  let maxBottom = 0
  for (let i = 0; i < children.length; i++) {
    const child = children[i] as HTMLElement
    const bottom = child.offsetTop + child.offsetHeight
    if (bottom > maxBottom) maxBottom = bottom
  }
  if (maxBottom > 0) {
    measuredHeight.value = maxBottom
  }
}

let resizeTimer: ReturnType<typeof setTimeout>

// 监听items变化
watch(() => props.items, () => {
  nextTick(() => {
    calculateItemPositions()
  })
}, { deep: true })

// 监听loading状态变化
watch(() => props.loading, (newVal) => {
  if (!newVal) {
    nextTick(() => {
      calculateItemPositions()
    })
  }
})

watch(columnCount, () => {
  nextTick(() => {
    calculateItemPositions()
  })
})

let resizeObserver: ResizeObserver | null = null

const handleForceRecalculate = () => {
  nextTick(() => {
    columnCount.value = calculateColumnCount()
    calculateItemPositions()
  })
}

onMounted(() => {
  columnCount.value = calculateColumnCount()
  nextTick(() => {
    calculateItemPositions()
  })
  
  // 监听自定义布局更新事件
  window.addEventListener('waterfall-recalculate', handleForceRecalculate)
  
  // 使用 ResizeObserver 监听容器大小变化
  if (containerRef.value) {
    let lastWidth = 0
    resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width } = entry.contentRect
        if (width > 0 && Math.abs(width - lastWidth) > 1) {
          lastWidth = width
          clearTimeout(resizeTimer)
          resizeTimer = setTimeout(() => {
            const newColumnCount = calculateColumnCount()
            
            if (newColumnCount !== columnCount.value) {
              columnCount.value = newColumnCount
            }
            
            nextTick(() => {
              calculateItemPositions()
            })
          }, 30)
        }
      }
    })
    
    resizeObserver.observe(containerRef.value)
    
    let parentElement = containerRef.value.parentElement
    while (parentElement) {
      resizeObserver.observe(parentElement)
      parentElement = parentElement.parentElement
      if (parentElement?.tagName === 'BODY' || parentElement?.classList.contains('layout-container')) {
        break
      }
    }
  }
})

onUnmounted(() => {
  if (resizeObserver) {
    resizeObserver.disconnect()
    resizeObserver = null
  }
  
  window.removeEventListener('waterfall-recalculate', handleForceRecalculate)
  
  if (resizeTimer) {
    clearTimeout(resizeTimer)
  }
  
  clearAnimationTimeouts()
})

// 加载更多按钮点击事件
const emit = defineEmits<{
  loadMore: []
}>()

const handleLoadMore = () => {
  emit('loadMore')
}

// 暴露重新计算布局的方法
const recalculateLayout = () => {
  nextTick(() => {
    columnCount.value = calculateColumnCount()
    calculateItemPositions()
  })
}

defineExpose({
  recalculateLayout
})
</script>

<template>
  <div class="waterfall-wrapper relative w-full">
    <div ref="containerRef" class="waterfall-container relative w-full" :style="{ height: containerHeight + 'px' }">
      <div 
        v-for="(item, index) in items" 
        :key="item.id || index"
        class="waterfall-item absolute transition-all duration-500 ease-out"
        :class="{
          'item-visible': itemVisible[index],
          'item-hidden': !itemVisible[index]
        }"
        :style="{
          left: itemPositions[index]?.left + 'px',
          top: itemPositions[index]?.top + 'px',
          width: itemPositions[index]?.width + 'px'
        }"
      >
        <div class="waterfall-item-content w-full">
          <slot :item="item" :index="index" />
        </div>
      </div>
    </div>

    <!-- 加载更多按钮 -->
    <div
      v-if="showLoadMore && !loading && items.length > 0"
      class="load-more-wrapper flex justify-center"
      :style="{ marginTop: '20px' }"
    >
      <button
        @click="handleLoadMore"
        class="load-more-btn px-4 py-2 text-gray-600 hover:text-blue-500 transition-colors duration-200 text-sm font-medium border-none bg-transparent cursor-pointer"
      >
        加载更多
      </button>
    </div>
  </div>
</template>

<style scoped>
.waterfall-container {
  position: relative;
}

.waterfall-item {
  will-change: transform, opacity;
}

.waterfall-item.item-hidden {
  opacity: 0;
  transform: translateY(30px);
}

.waterfall-item.item-visible {
  opacity: 1;
  transform: translateY(0);
}

.waterfall-item-content {
  overflow: hidden;
  min-height: 100%;
}
</style>