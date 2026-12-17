import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import i18n from "@/i18n";

// 样式导入
import 'vfonts/FiraCode.css'
import './assets/main.css'
import './index.css'

// 导入字体图标
import { library } from '@fortawesome/fontawesome-svg-core'
import { far } from '@fortawesome/free-regular-svg-icons'
import { fas } from '@fortawesome/free-solid-svg-icons'
import { fab } from '@fortawesome/free-brands-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'

// 导入字体
library.add(far)
library.add(fas)
library.add(fab)

// 新版本部署后，已打开的页面里旧的分块文件不再存在：捕获加载失败，刷新一次以加载新版本
// （同一会话 30 秒内最多自动刷新一次，避免网络故障时反复刷新）
function reloadForNewVersion() {
  try {
    const last = Number(sessionStorage.getItem('leaf-chunk-reload') || 0)
    if (Date.now() - last < 30000) return false
    sessionStorage.setItem('leaf-chunk-reload', String(Date.now()))
  } catch (e) { /* 存储不可用时直接刷新 */ }
  window.location.reload()
  return true
}
window.addEventListener('vite:preloadError', (event) => {
  if (reloadForNewVersion()) event.preventDefault()
})
router.onError((error) => {
  if (/Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(String(error?.message || error))) {
    reloadForNewVersion()
  }
})

// 创建应用
const app = createApp(App)

// 全局注册FontAwesomeIcon组件
app.component('FontAwesomeIcon', FontAwesomeIcon)

// 使用插件
app.use(createPinia())
app.use(router)
app.use(i18n)

// 挂载应用
app.mount('#app')
