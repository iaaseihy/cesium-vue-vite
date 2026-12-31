import {
  CustomDataSource, ScreenSpaceEventHandler,
  type Cesium3DTileset, type DataSource, type Entity, type Event, type ImageryLayer, type ImageryProvider,
  type PostProcessStage, type PostProcessStageComposite, type ScreenSpaceEventType, type Viewer,
} from 'cesium'
import { BaseContext } from '@/core/BaseContext'
import type { Reading } from '@/core/types'

type Disposer = () => void

/** 功能模块接触场景的唯一入口：凡是经它创建或修改的东西，切换功能时按相反顺序自动撤销。 */
export class FeatureContext extends BaseContext {
  private source?: CustomDataSource

  constructor(readonly viewer: Viewer, id: string, onReport: (readings: Reading[]) => void) { super(id, onReport) }

  get scene() { return this.viewer.scene }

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

  /** 替换分辨率固定的后处理链。移除时 Cesium 会销毁旧链，退出只需清理当前链。 */
  postProcessSlot() {
    let current: PostProcessStageComposite | undefined
    const clear = () => { if (current) this.scene.postProcessStages.remove(current as unknown as PostProcessStage) }
    this.onDispose(clear)
    return (stage: PostProcessStageComposite) => {
      clear()
      this.scene.postProcessStages.add(stage)
      current = stage
    }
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
}
