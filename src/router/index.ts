import {createRouter, createWebHistory} from 'vue-router'
import routes from "@/router/routes";
import { useUserStore } from "@/stores/user";
import {useLocaleStore} from "@/stores/locale";
import { usePageTitle } from "@/composables/usePageTitle";

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

router.beforeEach(async (to, from, next) => {
  const userStore = useUserStore()
  const localeStore = useLocaleStore()

  if (to.meta.auth && ! userStore.token && to.name !== 'Login') {
    return next({ name: 'Login' })
  } else {
    // TODO 在什么时候刷新用户信息？
    if (userStore.token && ! userStore.isLoggedIn) {
      try {
        await userStore.fetchUserProfile()
        // 根据用户配置的语言设置语言
        if (userStore.profile?.options.language) {
          localeStore.setLocale(userStore.profile.options.language)
        }

        userStore.computeMissingBindings()
      } catch (error) {
        // 如果获取用户信息失败，可能token已过期，清理token
        console.warn('Failed to fetch user profile:', error)
      }
    }
  }

  // Force-bind check: redirect to force-bind page if user has missing bindings
  // Only intercept auth-required routes to allow logout, public pages, etc.
  if (userStore.isLoggedIn && userStore.missingBindings.length > 0 && to.meta.auth) {
    if (to.name !== 'userForceBind') {
      return next({ name: 'userForceBind' })
    }
  }

  next()
})

router.afterEach((to) => {
  // 设置页面标题
  const { setTitle } = usePageTitle()
  if (to.meta.title != undefined) {
    setTitle('', to.meta.title as string)
  }
})


export default router
