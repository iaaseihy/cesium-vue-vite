import type { Reading } from './types'

type Disposer = () => void

/** 功能的生命周期：登记过的东西在切换功能时按相反顺序自动撤销。 */
export class BaseContext {
  private readonly disposers: Disposer[] = []
  private readonly abort = new AbortController()

  constructor(readonly id: string, private readonly onReport: (readings: Reading[]) => void) {}

  get signal() { return this.abort.signal }
  get disposed() { return this.abort.signal.aborted }

  onDispose(fn: Disposer): void {
    if (this.disposed) fn()
    else this.disposers.push(fn)
  }

  /** 所有 await 都要包一层：功能已被切走时抛 AbortError，由 FeatureRunner 吞掉。 */
  async guard<T>(promise: Promise<T>, discard?: (value: T) => void): Promise<T> {
    const value = await promise
    if (this.disposed) {
      discard?.(value)
      throw new DOMException(`${this.id} disposed`, 'AbortError')
    }
    return value
  }

  /** 改场景属性必须走这里，退出时恢复原值。 */
  set<T extends object, K extends keyof T>(target: T, key: K, value: T[K]): void {
    const previous = target[key]
    target[key] = value
    this.onDispose(() => { target[key] = previous })
  }

  /** 把测量结果等读数显示到右侧面板。 */
  report(readings: Reading[]): void {
    if (!this.disposed) this.onReport(readings)
  }

  dispose(): void {
    if (this.disposed) return
    this.abort.abort()
    while (this.disposers.length) {
      try { this.disposers.pop()!() }
      catch (error) { console.error(`[${this.id}] dispose failed`, error) }
    }
  }
}
