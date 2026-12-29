import {
  PerspectiveCamera, Raycaster, SRGBColorSpace, Scene, TextureLoader, Vector2,
  type Intersection, type Texture, type WebGLRenderer,
} from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js'
import { BaseContext } from '@/core/BaseContext'
import type { Reading } from '@/core/types'
import { disposeObject } from './dispose'

type FrameListener = (delta: number, elapsed: number) => void

/** Three.js 功能的唯一入口。每个功能有独立的场景和相机，共用一个渲染器；场景里的物体退出时自动释放。 */
export class ThreeContext extends BaseContext {
  readonly scene = new Scene()
  readonly camera: PerspectiveCamera
  readonly controls: OrbitControls
  private readonly listeners = new Set<FrameListener>()
  private elapsed = 0

  constructor(readonly renderer: WebGLRenderer, id: string, onReport: (readings: Reading[]) => void) {
    super(id, onReport)
    this.camera = new PerspectiveCamera(50, 1, 0.1, 5000)
    this.controls = new OrbitControls(this.camera, renderer.domElement)
    this.controls.enableDamping = true
    this.onDispose(() => {
      this.controls.dispose()
      if (this.scene.background && 'dispose' in this.scene.background) this.scene.background.dispose()
      disposeObject(this.scene)
      this.scene.clear()
    })
  }

  /** 每帧调用，单位为秒。不要自己写 requestAnimationFrame。 */
  onFrame(listener: FrameListener): void {
    this.listeners.add(listener)
  }

  /** 由 stage 每帧调用。 */
  tick(delta: number): void {
    this.elapsed += delta
    for (const listener of this.listeners) listener(delta, this.elapsed)
    this.controls.update()
  }

  /** color 表示颜色贴图；法线、透明度等数据贴图传 false。 */
  async loadTexture(url: string, color = true): Promise<Texture> {
    const texture = await this.guard(new TextureLoader().loadAsync(url), (value) => value.dispose())
    if (color) texture.colorSpace = SRGBColorSpace
    this.onDispose(() => texture.dispose())
    return texture
  }

  /** 加载并放入场景。动画在返回值的 animations 里。 */
  async loadModel(url: string): Promise<GLTF> {
    const model = await this.guard(new GLTFLoader().loadAsync(url), (value) => disposeObject(value.scene))
    this.scene.add(model.scene)
    return model
  }

  /** 点击画面时给出命中的物体，由近到远。拖动旋转不算点击。 */
  onClick(action: (hits: Intersection[]) => void): void {
    const canvas = this.renderer.domElement
    const start = new Vector2()
    const raycaster = new Raycaster()
    const options = { signal: this.signal }
    canvas.addEventListener('pointerdown', (event) => { start.set(event.clientX, event.clientY) }, options)
    canvas.addEventListener('pointerup', (event) => {
      if (start.distanceTo(new Vector2(event.clientX, event.clientY)) > 4) return
      const { left, top, width, height } = canvas.getBoundingClientRect()
      raycaster.setFromCamera(new Vector2(((event.clientX - left) / width) * 2 - 1, 1 - ((event.clientY - top) / height) * 2), this.camera)
      action(raycaster.intersectObjects(this.scene.children, true))
    }, options)
  }
}
