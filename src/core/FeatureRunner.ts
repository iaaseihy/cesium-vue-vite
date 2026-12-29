import type { BaseContext } from './BaseContext'
import type { FeatureHandle, Setup } from './types'

/** 保证同一块画布上同一时刻只有一个功能。 */
export class FeatureRunner<C extends BaseContext> {
  private current?: C

  constructor(private readonly createContext: (id: string) => C) {}

  /** 返回 undefined 表示启动途中已被别的功能取代。 */
  async start(id: string, load: () => Promise<Setup<C>>, params: Record<string, any>): Promise<FeatureHandle | undefined> {
    this.stop()
    const ctx = this.createContext(id)
    this.current = ctx
    try {
      const setup = await ctx.guard(load())
      const handle = (await setup(ctx, params)) ?? {}
      return ctx.disposed ? undefined : handle
    } catch (error) {
      const superseded = ctx.disposed
      ctx.dispose()
      if (superseded) return undefined
      throw error
    }
  }

  stop(): void {
    this.current?.dispose()
    this.current = undefined
  }
}
