/**
 * 接口根地址，去除末尾斜杠，避免与以 / 开头的接口路径拼接出双斜杠
 */
export const apiBaseUrl = import.meta.env.VITE_APP_API_URL.replace(/\/+$/, '')

/**
 * 获取接口请求的错误信息，请求成功时返回 null
 *
 * SDK 请求失败（如 404、422、500）时不会抛出异常，错误放在 error 中；
 * 业务错误为 HTTP 200 且 status 为 error
 * @param result SDK 请求结果
 * @param fallback 没有错误信息时使用的提示
 */
const getError = (result: any, fallback: string): string | null => {
  if (!result?.error && result?.data?.status === 'success') {
    return null
  }

  return result?.error?.message || result?.data?.message || fallback
}

export default {
  getError,
}
