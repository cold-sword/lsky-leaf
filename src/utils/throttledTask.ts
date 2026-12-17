/**
 * 节流执行的任务，执行时传入取消信号，任务中的请求应使用该信号，被取消后尽快结束并且不再改动任何状态
 */
export type ThrottledTask = (signal: AbortSignal) => unknown

/**
 * 节流执行任务，用于合并短时间内的多次刷新
 *
 * - 调用后至少等待 delay 毫秒才执行，且距离上一次开始执行至少间隔 interval 毫秒，执行频率不超过每 interval 毫秒一次
 * - 等待期间的多次调用合并为一次，执行的是最后一次调用传入的任务
 * - 任务不会并发执行：执行期间再次调用，会在本次执行真正结束后再按上述规则重新安排
 * - 每次调用之后都一定会有一次在该调用之后开始的执行，最后一次调用的任务不会丢失
 * - 单次执行超过 maxRunTime 毫秒时通过取消信号取消任务中的请求，避免请求一直没有响应时阻塞之后的执行
 */
export function createThrottledTask(delay: number, interval: number, maxRunTime = 30000) {
  let latestTask: ThrottledTask | null = null
  let timer: ReturnType<typeof setTimeout> | null = null
  let lastStartedAt = Number.NEGATIVE_INFINITY
  let running = false
  let rerun = false

  const schedule = () => {
    // 正在执行时，结束后再重新安排
    if (running) {
      rerun = true
      return
    }

    // 已经安排了执行，执行时会使用最新的任务
    if (timer !== null) return

    const now = Date.now()
    const startAt = Math.max(now + delay, lastStartedAt + interval)
    timer = setTimeout(run, startAt - now)
  }

  const run = async () => {
    timer = null

    const task = latestTask
    if (!task) return

    // 取出后不再持有任务，避免长期引用发起刷新的组件
    latestTask = null
    running = true
    lastStartedAt = Date.now()

    // 超时后取消本次执行中的请求，等任务真正结束后才允许下一次执行
    const controller = new AbortController()
    const timeoutTimer = setTimeout(() => controller.abort(), maxRunTime)

    try {
      await task(controller.signal)
    } finally {
      clearTimeout(timeoutTimer)
      running = false
      if (rerun) {
        rerun = false
        schedule()
      }
    }
  }

  return (task: ThrottledTask) => {
    latestTask = task
    schedule()
  }
}
