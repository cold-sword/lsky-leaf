/**
 * 设备检测 Composable
 */

import { ref, onMounted, onUnmounted } from 'vue'

export function useDevice() {
  const isMobile = ref(false)
  const breakpoint = 768 // 统一的移动端断点

  function checkIsMobile() {
    isMobile.value = window.innerWidth < breakpoint
  }

  onMounted(() => {
    checkIsMobile()
    window.addEventListener('resize', checkIsMobile)
  })

  onUnmounted(() => {
    window.removeEventListener('resize', checkIsMobile)
  })

  return {
    isMobile,
    breakpoint
  }
}