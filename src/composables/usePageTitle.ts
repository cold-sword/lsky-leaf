import { ref, watch } from 'vue'
import { useConfigStore } from '@/stores/config'
import i18n from '@/i18n'

const pageTitle = ref<string>('')
const defaultSiteName = window.document.title

export function usePageTitle() {
  const configStore = useConfigStore()

  const updateDocumentTitle = (translatedTitle: string, siteName: string, subtitle?: string) => {
    const fullSiteName = subtitle ? `${siteName} - ${subtitle}` : siteName
    document.title = translatedTitle ? `${translatedTitle} - ${fullSiteName}` : fullSiteName
  }

  const setTitle = (title: string, translateKey?: string) => {
    // 使用全局 i18n 实例进行翻译
    const translatedTitle = translateKey ? i18n.global.t(translateKey) : title
    pageTitle.value = translatedTitle
    
    // 获取网站名称和副标题
    const siteName = configStore.configs?.site.title || defaultSiteName
    const subtitle = configStore.configs?.site.subtitle
    
    // 立即设置标题（使用当前可用的信息）
    updateDocumentTitle(translatedTitle, siteName, subtitle)
    
    // 如果配置还没加载，监听配置变化并更新标题
    if (!configStore.configs?.site.title) {
      const stopWatcher = watch(
        () => configStore.configs?.site.title,
        (newSiteName) => {
          if (newSiteName) {
            const newSubtitle = configStore.configs?.site.subtitle
            updateDocumentTitle(translatedTitle, newSiteName, newSubtitle)
            stopWatcher() // 停止监听
          }
        },
        { immediate: false }
      )
    }
  }

  const getTitle = () => pageTitle.value

  return {
    pageTitle,
    setTitle,
    getTitle
  }
}