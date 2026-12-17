import {computed} from "vue";
import {useConfigStore} from "@/stores/config";

/**
 * 绿叶主题：统一读取 /api/v2/configs 返回的 site（当前启用主题的设置，兼容 XTheme 字段）
 * 并在后台未填写时提供合理的默认内容，保证首页不会出现空白模块。
 */

export interface IconItem {
  icon?: string | null
  title?: string | null
  desc?: string | null
}

export interface FaqItem {
  question?: string | null
  answer?: string | null
}

export interface FriendLink {
  name?: string | null
  url?: string | null
}

export type AdModule = 'features' | 'scenarios' | 'stats' | 'faq'

export interface AdSlot {
  enabled?: boolean
  type?: 'html' | 'image' | null
  content?: string | null
  image_url?: string | null
  link_url?: string | null
}

const DEFAULT_FEATURES: IconItem[] = [
  {icon: 'fa-bolt', title: '极速上传', desc: '拖拽、粘贴、批量上传都支持，大图自动压缩并生成缩略图，几秒就能拿到外链。'},
  {icon: 'fa-link', title: '多格式外链', desc: '一键复制 URL、HTML、Markdown、BBCode 等多种格式，直接贴进博客与论坛。'},
  {icon: 'fa-shield-halved', title: '稳定安全', desc: '图片多重校验与违规检测，配合访问控制与防盗链，放心长期存放。'},
  {icon: 'fa-folder-tree', title: '相册管理', desc: '相册、标签与搜索让成千上万张图片井井有条，还能一键分享整个相册。'},
]

const DEFAULT_SCENARIOS: IconItem[] = [
  {icon: 'fa-pen-nib', title: '博客配图', desc: '为文章快速生成稳定外链，迁移博客也不用担心图片失效。'},
  {icon: 'fa-comments', title: '论坛社区', desc: '发帖、回帖随手贴图，多种外链格式即贴即用。'},
  {icon: 'fa-code', title: '开发文档', desc: '通过 API 与令牌接入自动化流程，README、Wiki 截图轻松管理。'},
  {icon: 'fa-images', title: '个人相册', desc: '把生活照片集中存放，随时随地浏览、整理与分享。'},
]

const DEFAULT_FAQ: FaqItem[] = [
  {question: '支持哪些图片格式？', answer: '支持 JPG、PNG、GIF、WebP、AVIF、SVG、BMP、ICO 等常见格式，具体以站点的上传设置为准。'},
  {question: '上传的图片会被压缩吗？', answer: '原图会按站点设置保存，同时自动生成缩略图用于列表展示，外链默认访问原图。'},
  {question: '不注册可以上传吗？', answer: '如果站点开启了游客上传就可以直接上传；注册登录后还能管理相册、查看历史记录和使用 API。'},
  {question: '如何通过 API 上传？', answer: '登录后在「令牌」页面创建访问令牌，然后按照接口文档携带 Bearer Token 调用上传接口即可。'},
]

// 主题构建模式下 .env 里是 Blade 表达式（由后端渲染到 index.html），不能当作 JS 兜底文本
function envText(value?: string): string {
  return value && !value.includes('{{') ? value : ''
}

function nonEmpty<T>(list: T[] | null | undefined, key: keyof T): T[] {
  return (list || []).filter((item) => item && (item[key] as any))
}

export function useSite() {
  const configStore = useConfigStore()

  const site = computed<Record<string, any>>(() => configStore.configs?.site || {})
  const app = computed<Record<string, any>>(() => configStore.configs?.app || {})

  const title = computed<string>(() => site.value.title || app.value.name || envText(import.meta.env.VITE_APP_TITLE))
  const subtitle = computed<string>(() => site.value.subtitle || '')
  const description = computed<string>(() => site.value.description || envText(import.meta.env.VITE_APP_DESCRIPTION))

  const heroTitle = computed<string>(() => site.value.homepage_title || title.value)
  const heroDescription = computed<string>(() =>
    site.value.homepage_description || subtitle.value || description.value || '简单、快速、稳定的图片托管服务')

  // 前后端分离时，后台填写的相对路径（如 /assets/favicon.ico）要拼上后端地址
  const backendUrl = (path: string): string => {
    if (!path || /^(https?:)?\/\//i.test(path) || path.startsWith('data:')) return path
    try {
      return new URL(path, app.value.url || window.location.origin).toString()
    } catch {
      return path
    }
  }

  // 主题设置里填写的图标；未填写时品牌标识使用内置叶子图标
  const iconUrl = computed<string>(() => backendUrl(site.value.icon_url || ''))
  const logoHtml = computed<string>(() => site.value.logo_html || '')

  const features = computed<IconItem[]>(() => {
    const list = nonEmpty<IconItem>(site.value.features, 'title')
    return list.length ? list : DEFAULT_FEATURES
  })
  const scenarios = computed<IconItem[]>(() => {
    const list = nonEmpty<IconItem>(site.value.scenarios, 'title')
    return list.length ? list : DEFAULT_SCENARIOS
  })
  const faq = computed<FaqItem[]>(() => {
    const list = nonEmpty<FaqItem>(site.value.faq, 'question')
    return list.length ? list : DEFAULT_FAQ
  })
  const friendLinks = computed<FriendLink[]>(() => nonEmpty<FriendLink>(site.value.friend_links, 'url'))

  // 绿叶动态背景：后台可关闭，默认开启
  const leafEffect = computed<boolean>(() => site.value.leaf_effect !== false && site.value.leaf_effect !== '0')
  const leafDensity = computed<string>(() => site.value.leaf_density || 'medium')

  function ad(module: AdModule, side: 'left' | 'right'): AdSlot | null {
    const slot: AdSlot | undefined = site.value.ads?.[module]?.[side]
    if (!slot || !slot.enabled) return null
    if (slot.type === 'image' && slot.image_url) return slot
    if (slot.type === 'html' && slot.content) return slot
    return null
  }

  return {
    site, app, title, subtitle, description, heroTitle, heroDescription,
    iconUrl, logoHtml, features, scenarios, faq, friendLinks, ad, backendUrl, leafEffect, leafDensity,
  }
}

/**
 * 把 XTheme 里填写的 FontAwesome 名称（如 "fa-link"、"fas fa-link"、"fa-brands fa-github"）
 * 转换成 FontAwesomeIcon 的 icon 参数
 */
export function faIcon(name?: string | null): [string, string] {
  if (!name) return ['fas', 'leaf']
  const parts = name.trim().split(/\s+/)
  let prefix = 'fas'
  let icon = 'leaf'
  for (const part of parts) {
    if (['fab', 'fa-brands'].includes(part)) prefix = 'fab'
    else if (['far', 'fa-regular'].includes(part)) prefix = 'far'
    else if (['fas', 'fa-solid'].includes(part)) prefix = 'fas'
    else if (part.startsWith('fa-')) icon = part.slice(3)
    else icon = part
  }
  return [prefix, icon]
}
