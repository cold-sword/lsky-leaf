import {ref} from 'vue'
import {useRoute, useRouter} from 'vue-router'
import {useMessage} from 'naive-ui'
import {useI18n} from 'vue-i18n'
import {type GetConfigsResponse, getOauthByIdRedirect, postOauthByIdLogin} from '@/api'
import app from '@/utils/app'
import {consumeOAuthState, getPendingOAuthToken, saveOAuthState, setPendingOAuthToken} from '@/utils/oauthState'
import {useUserStore} from '@/stores/user'
import {useLayoutStore} from '@/stores/layout'

type Socialite = GetConfigsResponse['data']['app']['socialites'][number]

export type SocialiteCallback = {
  driverId: string
  code: string
  state: string
}

/**
 * 三方登录、绑定共用流程
 */
export function useSocialiteLogin() {
  const route = useRoute()
  const router = useRouter()
  const message = useMessage()
  const { t } = useI18n()

  // 待绑定的三方账号 token，只从当前标签页的 sessionStorage 读取
  const pendingToken = ref(getPendingOAuthToken())

  const setPendingToken = (token: string) => {
    setPendingOAuthToken(token)
    pendingToken.value = token
  }

  // 清除待绑定的三方账号 token（取消绑定或绑定完成后调用）
  const clearPendingToken = () => setPendingToken('')

  const showAuthorizationFailed = () => {
    message.error(t('Third-party authorization failed or expired. Please try again.'))
  }

  /**
   * 跳转到三方授权页面
   *
   * @param socialite 登录驱动
   * @param action 操作类型，bind 时回跳到个人资料页的第三方账号标签
   */
  const openSocialiteUrl = async (socialite: Socialite, action: 'login' | 'bind' = 'login') => {
    const query = new URLSearchParams({
      ...(action === 'bind' ? {tab: 'social'} : {}),
      driver_id: socialite.id.toString(),
    })
    const result = await getOauthByIdRedirect({
      path: {
        id: socialite.id.toString(),
      },
      query: {
        redirect_url: `${app.getWithoutQueryUrl()}?${query.toString()}`,
        action,
      }
    })
    if (result.data?.status !== 'success') {
      if (result.data?.message) {
        message.error(result.data.message)
      }
      return
    }

    saveOAuthState(result.data.data.state)
    window.location.replace(result.data.data.redirect_url)
  }

  /**
   * 处理回调中的授权错误（用户拒绝授权、state 失效等），只清除本次授权的 state，不影响其他标签页进行中的授权
   *
   * @returns 存在错误时返回 true
   */
  const consumeCallbackError = (): boolean => {
    if (!route.query.error) {
      return false
    }

    consumeOAuthState(route.query.state?.toString() || '')
    showAuthorizationFailed()
    return true
  }

  /**
   * 读取并校验三方授权回调参数，校验后清除地址栏中的回调参数
   *
   * 校验 state 确认授权由当前浏览器发起，防止 OAuth CSRF
   *
   * @returns 非回调或校验失败时返回 null
   */
  const readCallback = async (): Promise<SocialiteCallback | null> => {
    const query = route.query
    const driverId = query.driver_id?.toString() || ''
    const code = query.code?.toString() || ''
    const state = query.state?.toString() || ''
    const hasError = !!query.error

    if (!hasError && (!driverId || !code)) {
      return null
    }

    // 保留个人资料页的标签参数
    await router.replace({query: query.tab ? {tab: query.tab} : {}})

    if (hasError) {
      consumeOAuthState(state)
      showAuthorizationFailed()
      return null
    }

    if (!consumeOAuthState(state)) {
      showAuthorizationFailed()
      return null
    }

    return {driverId, code, state}
  }

  /**
   * 处理三方授权登录回调
   *
   * 返回 202 表示需要绑定或注册账号，token 只保存在 sessionStorage，注册或登录时一并提交即可绑定
   *
   * @returns 登录成功时返回 Bearer token，其余情况返回 null
   */
  const handleCallback = async (): Promise<string | null> => {
    const callback = await readCallback()
    if (!callback) {
      return null
    }

    const result = await postOauthByIdLogin({
      path: {
        id: callback.driverId,
      },
      body: {
        code: callback.code,
        state: callback.state,
      },
    })

    if (result.status === 202) {
      setPendingToken(result.data?.data.token?.toString() || '')
      return null
    }

    if (result.data?.status === 'success') {
      return result.data.data.token
    }

    if (result.data?.message) {
      message.error(result.data.message)
    }
    return null
  }

  /**
   * 登录、注册页挂载时调用：已登录则进入控制台，否则处理三方授权登录回调
   *
   * @returns 三方登录成功时返回 Bearer token
   */
  const resolveAuthPage = async (): Promise<string | null> => {
    if (useUserStore().isLoggedIn) {
      // 已登录用户（如绑定失败后被跳回登录页）先提示错误再进入控制台
      consumeCallbackError()
      router.push('/user/dashboard').then(() => {
        useLayoutStore().setSidebarOpen(true)
      })
      return null
    }

    return handleCallback()
  }

  return {
    pendingToken,
    clearPendingToken,
    openSocialiteUrl,
    readCallback,
    resolveAuthPage,
  }
}
