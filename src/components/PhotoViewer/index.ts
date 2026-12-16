/**
 * PhotoViewer 模块导出
 */

// 组件导出
export { default as PhotoViewer } from './PhotoViewer.vue'
export { default as PhotoDrawer } from './PhotoDrawer.vue'
export { default as ThumbnailList } from './ThumbnailList.vue'

// 类型导出
export type {
  PhotoItem,
  PhotoTag,
  PhotoUser,
  PhotoViewerConfig,
  DrawerConfig,
  DrawerField,
  ControlsConfig,
  PhotoViewerEmits,
  PhotoViewerSlots
} from './types/photo'


// Composables 导出
export { useDevice } from './composables/useDevice'
export { useImageViewer } from './composables/useImageViewer'
export { useKeyboard } from './composables/useKeyboard'

import type { PhotoViewerConfig } from './types/photo'

// 默认配置
export const defaultPhotoViewerConfig: PhotoViewerConfig = {
  showThumbnails: true,
  showDrawer: true,
  drawerConfig: {
    defaultOpen: false,
    title: '图片信息'
  },
  controls: {
    showClose: true,
    showInfo: true,
    showNavigation: true
  }
}