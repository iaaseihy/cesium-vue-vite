import { Matrix4, type Viewer } from 'cesium'
import { FeatureContext } from './FeatureContext'
import type { FeatureHandle, FeatureSetup, Reading } from './types'

/** 保证同一时刻只有一个功能占用场景。 */
export class FeatureRunner {
  private current?: FeatureContext

  constructor(private readonly viewer: Viewer, private readonly onReport: (readings: Reading[]) => void) {}

  /** 返回 undefined 表示启动途中已被别的功能取代。 */
  async start(id: string, load: () => Promise<FeatureSetup>, params: Record<string, any>): Promise<FeatureHandle | undefined> {
    this.stop()
    const ctx = new FeatureContext(this.viewer, id, this.onReport)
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
    this.viewer.trackedEntity = undefined
    this.viewer.camera.cancelFlight()
    this.viewer.camera.lookAtTransform(Matrix4.IDENTITY)
  }
}
