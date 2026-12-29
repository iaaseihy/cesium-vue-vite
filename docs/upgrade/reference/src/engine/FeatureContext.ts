import {
  CustomDataSource, ScreenSpaceEventHandler,
  type Cesium3DTileset, type DataSource, type Entity, type Event, type ImageryLayer, type ImageryProvider,
  type PostProcessStage, type PostProcessStageComposite, type ScreenSpaceEventType, type Viewer,
} from 'cesium'
import type { Reading } from './types'

type Disposer = () => void

/** 功能模块接触场景的唯一入口：凡是经它创建或修改的东西，切换功能时按相反顺序自动撤销。 */
export class FeatureContext {
  private readonly disposers: Disposer[] = []
  private readonly abort = new AbortController()
  private source?: CustomDataSource

  constructor(
    readonly viewer: Viewer,
    readonly id: string,
    private readonly onReport: (readings: Reading[]) => void,
  ) {}

  get scene() { return this.viewer.scene }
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

  get entities() {
    if (!this.source) {
      const source = new CustomDataSource(this.id)
      this.source = source
      void this.viewer.dataSources.add(source)
      this.onDispose(() => this.viewer.dataSources.remove(source, true))
    }
    return this.source.entities
  }

  addEntity(options: Entity.ConstructorOptions): Entity {
    return this.entities.add(options)
  }

  /** 加载 GeoJSON、CZML、KML 等数据文件。 */
  async addDataSource<T extends DataSource>(loading: Promise<T>): Promise<T> {
    const source = await this.guard(loading)
    this.onDispose(() => this.viewer.dataSources.remove(source, true))
    void this.viewer.dataSources.add(source)
    return source
  }

  addPrimitive<T extends object>(primitive: T): T {
    this.scene.primitives.add(primitive)
    this.onDispose(() => this.scene.primitives.remove(primitive))
    return primitive
  }

  async addTileset(loading: Promise<Cesium3DTileset>): Promise<Cesium3DTileset> {
    return this.addPrimitive(await this.guard(loading, (tileset) => tileset.destroy()))
  }

  addPostProcess<T extends PostProcessStage | PostProcessStageComposite>(stage: T): T {
    this.scene.postProcessStages.add(stage)
    this.onDispose(() => this.scene.postProcessStages.remove(stage as PostProcessStage))
    return stage
  }

  addImagery(provider: ImageryProvider, index?: number): ImageryLayer {
    const layer = this.viewer.imageryLayers.addImageryProvider(provider, index)
    this.onDispose(() => this.viewer.imageryLayers.remove(layer, true))
    return layer
  }

  /** 返回的函数可提前解除监听；不调用也会随功能退出而解除。 */
  listen<A extends unknown[]>(event: Event<(...args: A) => void>, listener: (...args: A) => void): Disposer {
    const release = event.addEventListener(listener)
    this.onDispose(release)
    return release
  }

  /** 返回的函数可提前解除监听；不调用也会随功能退出而解除。 */
  onInput(type: ScreenSpaceEventType, action: (event: any) => void): Disposer {
    const input = new ScreenSpaceEventHandler(this.scene.canvas)
    input.setInputAction(action, type)
    const release = () => { if (!input.isDestroyed()) input.destroy() }
    this.onDispose(release)
    return release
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
