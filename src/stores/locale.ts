import {ref} from 'vue'
import {defineStore} from 'pinia'
import {useI18n} from "vue-i18n";

export const useLocaleStore = defineStore('language', () => {
  // 获取环境变量中的默认语言，如果没有设置则使用 zh-CN
  const defaultLocale = import.meta.env.VITE_APP_DEFAULT_LOCALE || 'zh-CN'
  const language = ref(localStorage.getItem('locale') || defaultLocale)

  const { locale } = useI18n();

  function getLocales() {
    return [
      {
        label: '简体中文',
        value: 'zh-CN',
      },
      {
        label: 'English',
        value: 'en-US',
      }
    ]
  }

  function setLocale(name: string) {
    language.value = name
    locale.value = name
    localStorage.setItem('locale', language.value)
  }

  return {
    locale: language,
    setLocale,
    getLocales,
  }
})