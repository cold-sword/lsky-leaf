/**
 * 键盘导航 Composable
 */

import { onMounted, onUnmounted } from 'vue'
import { isEditableTarget } from '@/utils/keyboard'

interface KeyboardOptions {
  onEscape?: () => void
  onArrowLeft?: () => void
  onArrowRight?: () => void
  onArrowUp?: () => void
  onArrowDown?: () => void
  onSpace?: () => void
  onEnter?: () => void
}

export function useKeyboard(options: KeyboardOptions) {
  function handleKeyDown(event: KeyboardEvent) {
    if (event.code !== 'Escape' && isEditableTarget(event.target)) {
      return
    }

    const preventDefaultKeys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space']
    if (preventDefaultKeys.includes(event.code)) {
      event.preventDefault()
    }

    switch (event.code) {
      case 'Escape':
        options.onEscape?.()
        break
      case 'ArrowLeft':
        options.onArrowLeft?.()
        break
      case 'ArrowRight':
        options.onArrowRight?.()
        break
      case 'ArrowUp':
        options.onArrowUp?.()
        break
      case 'ArrowDown':
        options.onArrowDown?.()
        break
      case 'Space':
        options.onSpace?.()
        break
      case 'Enter':
        options.onEnter?.()
        break
    }
  }

  onMounted(() => {
    document.addEventListener('keydown', handleKeyDown)
  })

  onUnmounted(() => {
    document.removeEventListener('keydown', handleKeyDown)
  })

  return {
    handleKeyDown
  }
}