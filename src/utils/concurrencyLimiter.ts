/**
 * 限制同时执行的异步任务数量，超出数量的任务按加入顺序排队，前面的任务结束后再开始
 *
 * @param limit 同时执行的任务数量
 * @return 执行任务的函数，返回任务的结果
 */
export function createConcurrencyLimiter(limit: number) {
  const waiting: Array<() => void> = []
  let active = 0

  const next = () => {
    if (active >= limit) return

    const start = waiting.shift()
    if (start) {
      active++
      start()
    }
  }

  return <T>(task: () => Promise<T>): Promise<T> => new Promise<T>((resolve, reject) => {
    waiting.push(() => {
      Promise.resolve()
        .then(task)
        .then(resolve, reject)
        .finally(() => {
          active--
          next()
        })
    })
    next()
  })
}
