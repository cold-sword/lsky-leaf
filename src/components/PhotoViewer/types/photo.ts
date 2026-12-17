/**
 * PhotoViewer 组件相关类型定义
 */

export interface PhotoItem {
  id: string | number
  src: string
  thumbnail?: string
  name?: string
  width?: number
  height?: number
  size?: number
  extension?: string
  created_at?: string
  updated_at?: string
  tags?: PhotoTag[]
  user?: PhotoUser
  is_public?: boolean
  is_liked?: boolean
  [key: string]: any
}

export interface PhotoTag {
  id: string | number
  name: string
  color?: string
}

export interface PhotoUser {
  id: string | number
  name: string
  username?: string
  avatar_url?: string
}

export interface PhotoViewerConfig {
  /** 是否显示缩略图列表 */
  showThumbnails?: boolean
  /** 是否显示信息抽屉 */
  showDrawer?: boolean
  /** 抽屉配置 */
  drawerConfig?: DrawerConfig
  /** 控制按钮配置 */
  controls?: ControlsConfig
}

export interface DrawerConfig {
  /** 默认是否打开 */
  defaultOpen?: boolean
  /** 显示的信息字段 */
  fields?: DrawerField[]
  /** 自定义标题 */
  title?: string
}

export interface DrawerField {
  key: string
  label: string
  formatter?: (value: any) => string
  show?: (photo: PhotoItem) => boolean
}

export interface ControlsConfig {
  /** 是否显示关闭按钮 */
  showClose?: boolean
  /** 是否显示信息按钮 */
  showInfo?: boolean
  /** 是否显示导航按钮 */
  showNavigation?: boolean
}

export interface PhotoViewerEmits {
  'update:show': [value: boolean]
  'update:currentPhotoId': [id: string | number]
  'photo:change': [photo: PhotoItem]
  'photo:load': [photo: PhotoItem]
  'photo:error': [photo: PhotoItem, error: Error]
  'drawer:toggle': [open: boolean]
}

export interface PhotoViewerSlots {
  /** 左上角扩展区域 */
  'top-left'?: { photo: PhotoItem }
  /** 右上角扩展区域 */
  'top-right'?: { photo: PhotoItem }
  /** 抽屉信息扩展内容 */
  'drawer-content'?: { photo: PhotoItem }
}