/**
 * 三方授权的本地记录：授权 state 与待绑定的三方账号 token
 */

const OAUTH_STATES_KEY = 'oauth_states'
const OAUTH_PENDING_TOKEN_KEY = 'oauth_pending_token'
// 与后端 state、待绑定 token 的有效期保持一致
const OAUTH_TTL = 30 * 60 * 1000
// 最多保留的进行中授权数量，避免异常情况下无限增长
const OAUTH_STATES_MAX = 20

/**
 * 读取进行中的授权 state（按发起顺序），剔除已过期或格式错误的记录
 */
const readStates = (): Map<string, number> => {
  const states = new Map<string, number>()
  try {
    const parsed = JSON.parse(localStorage.getItem(OAUTH_STATES_KEY) || '[]')
    if (Array.isArray(parsed)) {
      const now = Date.now()
      for (const item of parsed) {
        if (Array.isArray(item) && typeof item[0] === 'string' && item[0] !== '' && Number(item[1]) > now) {
          states.set(item[0], Number(item[1]))
        }
      }
    }
  } catch {
    // 格式错误时视为没有记录
  }
  return states
}

const writeStates = (states: Map<string, number>) => {
  const entries = [...states.entries()].slice(-OAUTH_STATES_MAX)
  if (entries.length > 0) {
    localStorage.setItem(OAUTH_STATES_KEY, JSON.stringify(entries))
  } else {
    localStorage.removeItem(OAUTH_STATES_KEY)
  }
}

/**
 * 记录发起三方授权时的 state，回调时用于确认授权由当前浏览器发起
 *
 * 使用 localStorage，兼容移动端唤起 App 授权后在新标签页返回的情况；
 * 每个 state 单独记录有效期，多个标签页同时发起授权时互不覆盖，回调时只消费匹配的记录。
 *
 * @param state
 */
export const saveOAuthState = (state?: string | null) => {
  if (!state) {
    return
  }
  try {
    const states = readStates()
    states.delete(state)
    states.set(state, Date.now() + OAUTH_TTL)
    writeStates(states)
  } catch {
    // 浏览器禁用存储时无法记录，回调时会校验失败
  }
}

/**
 * 校验回调携带的 state 是否由当前浏览器发起，只消费匹配的记录，不影响其他进行中的授权
 *
 * @param state
 */
export const consumeOAuthState = (state: string): boolean => {
  if (!state) {
    return false
  }
  try {
    const states = readStates()
    const valid = states.has(state)
    states.delete(state)
    writeStates(states)

    return valid
  } catch {
    // 无法读取存储时视为校验失败，避免被伪造的回调绕过
    return false
  }
}

/**
 * 获取待绑定的三方账号 token
 *
 * 只保存在当前标签页的 sessionStorage 中，不从地址栏读取，防止他人通过链接注入自己的三方账号
 */
export const getPendingOAuthToken = (): string => {
  try {
    const item = JSON.parse(sessionStorage.getItem(OAUTH_PENDING_TOKEN_KEY) || 'null')
    if (item && typeof item.token === 'string' && Number(item.expires) > Date.now()) {
      return item.token
    }
    sessionStorage.removeItem(OAUTH_PENDING_TOKEN_KEY)
  } catch {
    // 格式错误或浏览器禁用存储时视为没有待绑定的账号
  }
  return ''
}

/**
 * 保存或清除待绑定的三方账号 token
 *
 * @param token
 */
export const setPendingOAuthToken = (token?: string | null) => {
  try {
    if (token) {
      sessionStorage.setItem(OAUTH_PENDING_TOKEN_KEY, JSON.stringify({token, expires: Date.now() + OAUTH_TTL}))
    } else {
      sessionStorage.removeItem(OAUTH_PENDING_TOKEN_KEY)
    }
  } catch {
    // 浏览器禁用存储时忽略
  }
}
