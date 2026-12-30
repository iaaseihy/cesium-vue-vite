import {
  BlendingState, BoundingSphere, Buffer, BufferUsage, Cartesian3, ComponentDatatype, DrawCommand, Math as CesiumMath, Pass, PixelDatatype,
  PixelFormat, PrimitiveType, RenderState, Sampler, ShaderProgram, Texture, VertexArray,
} from 'cesium'
import { mulberry32 } from '@/lib/scatter'
import { MAX_LATITUDE, advance, sampleWind, spawn, type WindArea, type WindGrid } from '@/lib/wind'
import { HISTORY, LIFE, WIND_FRAGMENT, WIND_VERTEX } from './shaders'

const COUNT = 8000
const STEP_SECONDS = 0.05
/** 掉帧时一帧最多补这么多步，避免越补越慢。 */
const MAX_STEPS = 4
/** 气流画在离地这么高的位置（米），避开山地。 */
const ALTITUDE = 12000

/** 粒子在 CPU 上顺风移动，每一步只上传一行新位置；尾迹由显卡从历史位置连成。作为 primitive 加入场景。 */
export class WindTrails {
  speed = 1
  length = 1
  width = 2
  density = 1
  /** 新粒子出现的范围，随镜头变化。 */
  area: WindArea = { west: -180, east: 180, south: -90, north: 90 }
  /** 镜头高度（米）。粒子速度按它换算，远近看起来一样快。 */
  cameraHeight = 1e7
  private readonly random = mulberry32(29)
  private readonly position = new Float64Array(COUNT * 2)
  private readonly age = new Float32Array(COUNT)
  private readonly row = new Float32Array(COUNT * 4)
  private readonly trails: any
  private readonly command: any
  private readonly disposables: { destroy(): void }[]
  private head = 0
  private pending = 0
  private previous = performance.now()
  private destroyed = false

  constructor(context: any, private readonly grid: WindGrid, cameraHeight: number) {
    this.cameraHeight = cameraHeight
    this.trails = new Texture({
      context, width: COUNT, height: HISTORY, pixelFormat: PixelFormat.RGBA, pixelDatatype: PixelDatatype.FLOAT, sampler: Sampler.NEAREST,
      source: { width: COUNT, height: HISTORY, arrayBufferView: new Float32Array(COUNT * HISTORY * 4) }, flipY: false,
    })
    for (let i = 0; i < COUNT; i++) {
      this.respawn(i)
      this.age[i] = Math.floor(this.random() * LIFE)
    }
    // 先走满一条尾迹的长度，进来就能看到完整的气流。
    for (let i = 0; i < HISTORY; i++) this.step()

    const corners = Float32Array.from({ length: (HISTORY - 1) * 4 }, (_, i) => (i % 2 ? (i % 4 === 1 ? -1 : 1) : Math.floor(i / 4) / (HISTORY - 2)))
    const buffer = (typedArray: Float32Array) => Buffer.createVertexBuffer({ context, typedArray, usage: BufferUsage.STATIC_DRAW })
    const vertexArray = new VertexArray({
      context,
      attributes: [
        { index: 0, vertexBuffer: buffer(corners), componentsPerAttribute: 2, componentDatatype: ComponentDatatype.FLOAT },
        { index: 1, vertexBuffer: buffer(Float32Array.from({ length: COUNT }, (_, i) => i)), componentsPerAttribute: 1, componentDatatype: ComponentDatatype.FLOAT, instanceDivisor: 1 },
      ],
    })
    const shaderProgram = ShaderProgram.fromCache({
      context, vertexShaderSource: WIND_VERTEX, fragmentShaderSource: WIND_FRAGMENT, attributeLocations: { a_corner: 0, a_particle: 1 },
    })
    this.command = new DrawCommand({
      vertexArray, shaderProgram, owner: this, pass: Pass.OPAQUE, primitiveType: PrimitiveType.TRIANGLE_STRIP,
      count: (HISTORY - 1) * 2, instanceCount: COUNT, boundingVolume: new BoundingSphere(Cartesian3.ZERO, 6378137 + ALTITUDE),
      renderState: RenderState.fromCache({ depthTest: { enabled: true }, depthMask: false, blending: BlendingState.ALPHA_BLEND }),
      uniformMap: {
        u_trails: () => this.trails, u_head: () => this.head, u_fraction: () => Math.min(this.pending / STEP_SECONDS, 1),
        u_length: () => this.length, u_width: () => this.width, u_height: () => ALTITUDE,
      },
    })
    this.disposables = [this.trails, vertexArray, shaderProgram]
  }

  private respawn(i: number): void {
    const [lng, lat] = spawn(this.area, this.random)
    this.position[i * 2] = lng
    this.position[i * 2 + 1] = lat
    this.age[i] = 0
  }

  private step(): void {
    const { position, age, row, grid } = this
    const seconds = this.cameraHeight * 0.0055 * this.speed * STEP_SECONDS
    for (let i = 0; i < COUNT; i++) {
      const wind = sampleWind(grid, position[i * 2], position[i * 2 + 1])
      const [lng, lat] = advance(position[i * 2], position[i * 2 + 1], wind, seconds)
      position[i * 2] = lng
      position[i * 2 + 1] = lat
      if (++age[i] > LIFE || Math.abs(lat) > MAX_LATITUDE) this.respawn(i)
      row[i * 4] = CesiumMath.toRadians(position[i * 2])
      row[i * 4 + 1] = CesiumMath.toRadians(position[i * 2 + 1])
      row[i * 4 + 2] = Math.hypot(wind[0], wind[1])
      row[i * 4 + 3] = age[i]
    }
    this.head = (this.head + 1) % HISTORY
    this.trails.copyFrom({ yOffset: this.head, source: { width: COUNT, height: 1, arrayBufferView: row } })
  }

  update(frameState: any): void {
    if (!frameState.passes.render) return
    const now = performance.now()
    this.pending += (now - this.previous) / 1000
    this.previous = now
    for (let i = 0; i < MAX_STEPS && this.pending >= STEP_SECONDS; i++) {
      this.step()
      this.pending -= STEP_SECONDS
    }
    this.pending = Math.min(this.pending, STEP_SECONDS)
    this.command.instanceCount = Math.round(COUNT * this.density)
    frameState.commandList.push(this.command)
  }

  isDestroyed(): boolean { return this.destroyed }

  destroy(): void {
    this.destroyed = true
    for (const item of this.disposables) item.destroy()
  }
}
