import {ref} from "vue";
import {defineStore} from "pinia";
import {getUserProfile, type GetUserProfileResponse} from "@/api";
import {useConfigStore} from "@/stores/config";
import {setPendingOAuthToken} from "@/utils/oauthState";

export const useUserStore = defineStore('user', () => {
  const token = ref(localStorage.getItem('token') || null)
  const profile = ref<GetUserProfileResponse['data']>()
  const isLoggedIn = ref(false)
  const missingBindings = ref<string[]>([])

  function setToken(newToken: string) {
    token.value = newToken
    localStorage.setItem('token', newToken)
    // 登录后清除未完成的三方账号绑定，避免共用浏览器时被后续登录的账号误绑定
    setPendingOAuthToken(null)
  }

  function removeToken() {
    token.value = null;
    localStorage.removeItem('token')
    setPendingOAuthToken(null)
  }

  function setUserProfile(data: GetUserProfileResponse['data'] | any) {
    profile.value = data
  }

  function setIsLoggedIn(status: boolean) {
    isLoggedIn.value = status
  }

  function setOptions(options: any) {
    profile.value!.options = options;
  }

  function setMissingBindings(bindings: string[]) {
    missingBindings.value = bindings
  }

  function computeMissingBindings() {
    const settings = useConfigStore().configs?.app
    if (!settings || !profile.value) return
    const missing: string[] = []
    if (settings.user_email_verify && settings.force_bind_email && !profile.value.email_verified_at) {
      missing.push('email')
    }
    if (settings.user_phone_verify && settings.force_bind_phone && !profile.value.phone_verified_at) {
      missing.push('phone')
    }
    missingBindings.value = missing
  }

  /**
   * 获取用户信息
   *
   * @param options.signal 取消信号，请求被取消时不改动任何状态（不会因此退出登录）
   */
  async function fetchUserProfile(options: { signal?: AbortSignal } = {}) {
    const userResult = await getUserProfile({ signal: options.signal })
    if (options.signal?.aborted) {
      return
    }

    if (userResult.data?.status === 'success') {
      setUserProfile(userResult.data?.data as GetUserProfileResponse['data'])
      setIsLoggedIn(true)
    } else {
      removeToken()
      throw new Error(userResult.data?.message)
    }
  }

  return {
    token,
    profile,
    setToken,
    removeToken,
    isLoggedIn,
    setUserProfile,
    setIsLoggedIn,
    fetchUserProfile,
    setOptions,
    missingBindings,
    setMissingBindings,
    computeMissingBindings,
  }
})