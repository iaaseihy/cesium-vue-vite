import {
  BlendingState, BoundingSphere, Buffer, BufferUsage, Cartesian3, Cartesian4, ComponentDatatype, DrawCommand, IndexDatatype,
  Matrix4, Pass, PrimitiveType, RenderState, ShaderProgram, VertexArray,
} from 'cesium'
import type { ForestAssets } from './assets'
import { IMPOSTOR_FRAGMENT, IMPOSTOR_VERTEX, SHADOW_FRAGMENT, SHADOW_VERTEX, TREE_FRAGMENT, TREE_VERTEX } from './shaders'

export interface Tree {
  position: Cartesian3
  scale: number
  yaw: number
  species: number
  /** 0 至 1，0.5 为不变。 */
  tint: [number, number, number]
  normal: [number, number, number]
}

const STRIDE = 32
/** 每个树种最多同时画多少棵实体树，超出的继续用贴图。 */
const NEAR_LIMIT = 420
const LOCATIONS = { position: 0, corner: 0, normal: 1, st: 2, color: 3, a_place: 4, a_look: 5, a_tint: 6, a_ground: 7 }

function pack(trees: readonly Tree[]): ArrayBuffer {
  const data = new ArrayBuffer(trees.length * STRIDE)
  const floats = new Float32Array(data), bytes = new Uint8Array(data), signed = new Int8Array(data)
  trees.forEach((tree, i) => {
    floats.set([tree.position.x, tree.position.y, tree.position.z, tree.scale, tree.yaw, tree.species], i * 8)
    tree.tint.forEach((value, k) => { bytes[i * STRIDE + 24 + k] = Math.min(255, Math.max(0, Math.round(value * 255))) })
    tree.normal.forEach((value, k) => { signed[i * STRIDE + 28 + k] = Math.round(value * 127) })
  })
  return data
}

const instanceAttributes = (vertexBuffer: any) => {
  const shared = { vertexBuffer, strideInBytes: STRIDE, instanceDivisor: 1 }
  return [
    { ...shared, index: LOCATIONS.a_place, componentsPerAttribute: 4, componentDatatype: ComponentDatatype.FLOAT, offsetInBytes: 0 },
    { ...shared, index: LOCATIONS.a_look, componentsPerAttribute: 2, componentDatatype: ComponentDatatype.FLOAT, offsetInBytes: 16 },
    { ...shared, index: LOCATIONS.a_tint, componentsPerAttribute: 4, componentDatatype: ComponentDatatype.UNSIGNED_BYTE, offsetInBytes: 24, normalize: true },
    { ...shared, index: LOCATIONS.a_ground, componentsPerAttribute: 4, componentDatatype: ComponentDatatype.BYTE, offsetInBytes: 28, normalize: true },
  ]
}

/** 近处画实体树，远处画多角度贴图，全部实例化。作为 primitive 加入场景。 */
export class Forest {
  wind = 0
  time = 0
  /** 实体树的最远距离（米）。 */
  near = 130
  private readonly data: ArrayBuffer
  private readonly near_: { command: any; buffer: any; trees: Uint32Array; staging: Uint8Array }[]
  private readonly far: any[]
  private readonly programs: any[]
  private readonly arrays: any[]
  private readonly toLocal: Matrix4
  private readonly eye = new Cartesian3()
  private readonly look = new Cartesian3()
  private destroyed = false

  constructor(context: unknown, assets: ForestAssets, trees: readonly Tree[], modelMatrix: Matrix4) {
    this.data = pack(trees)
    this.toLocal = Matrix4.inverseTransformation(modelMatrix, new Matrix4())
    const local = BoundingSphere.fromPoints(trees.map((tree) => tree.position))
    local.radius += 30
    const boundingVolume = BoundingSphere.transform(local, modelMatrix)
    const species = assets.species.map((item) => new Cartesian4(item.height, item.radius, item.crown, 0))
    const uniformMap = {
      u_time: () => this.time, u_wind: () => this.wind, u_near: () => this.near, u_species: () => species,
      u_leaves: () => assets.leaves, u_bark: () => assets.bark, u_impostors: () => assets.impostors,
    }
    const program = (vertexShaderSource: string, fragmentShaderSource: string, names: (keyof typeof LOCATIONS)[]) => ShaderProgram.fromCache({
      context, vertexShaderSource, fragmentShaderSource,
      attributeLocations: Object.fromEntries([...names, 'a_place', 'a_look', 'a_tint', 'a_ground'].map((name) => [name, LOCATIONS[name as keyof typeof LOCATIONS]])),
    })
    const solid = program(TREE_VERTEX, TREE_FRAGMENT, ['position', 'normal', 'st', 'color'])
    const impostor = program(IMPOSTOR_VERTEX, IMPOSTOR_FRAGMENT, ['corner'])
    const shadow = program(SHADOW_VERTEX, SHADOW_FRAGMENT, ['corner'])
    this.programs = [solid, impostor, shadow]
    const opaque = RenderState.fromCache({ depthTest: { enabled: true }, depthMask: true })
    const base = { modelMatrix, boundingVolume, uniformMap, pass: Pass.OPAQUE, owner: this }

    this.near_ = assets.species.map((item, index) => {
      const vertexBuffer = Buffer.createVertexBuffer({ context, typedArray: item.vertices, usage: BufferUsage.STATIC_DRAW })
      const buffer = Buffer.createVertexBuffer({ context, sizeInBytes: NEAR_LIMIT * STRIDE, usage: BufferUsage.STREAM_DRAW })
      const mesh = { vertexBuffer, strideInBytes: 28 }
      const vertexArray = new VertexArray({
        context,
        attributes: [
          { ...mesh, index: LOCATIONS.position, componentsPerAttribute: 3, componentDatatype: ComponentDatatype.FLOAT, offsetInBytes: 0 },
          { ...mesh, index: LOCATIONS.normal, componentsPerAttribute: 4, componentDatatype: ComponentDatatype.BYTE, offsetInBytes: 12, normalize: true },
          { ...mesh, index: LOCATIONS.st, componentsPerAttribute: 2, componentDatatype: ComponentDatatype.FLOAT, offsetInBytes: 16 },
          { ...mesh, index: LOCATIONS.color, componentsPerAttribute: 4, componentDatatype: ComponentDatatype.UNSIGNED_BYTE, offsetInBytes: 24, normalize: true },
          ...instanceAttributes(buffer),
        ],
        indexBuffer: Buffer.createIndexBuffer({ context, typedArray: item.indices, usage: BufferUsage.STATIC_DRAW, indexDatatype: IndexDatatype.UNSIGNED_SHORT }),
      })
      return {
        buffer, staging: new Uint8Array(NEAR_LIMIT * STRIDE),
        trees: Uint32Array.from(trees.flatMap((tree, i) => (tree.species === index ? [i] : []))),
        command: new DrawCommand({ ...base, vertexArray, shaderProgram: solid, renderState: opaque, primitiveType: PrimitiveType.TRIANGLES, instanceCount: 1 }),
      }
    })
    const quads = new VertexArray({
      context,
      attributes: [
        {
          index: LOCATIONS.corner, componentsPerAttribute: 2, componentDatatype: ComponentDatatype.FLOAT,
          vertexBuffer: Buffer.createVertexBuffer({ context, typedArray: new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), usage: BufferUsage.STATIC_DRAW }),
        },
        ...instanceAttributes(Buffer.createVertexBuffer({ context, typedArray: new Uint8Array(this.data), usage: BufferUsage.STATIC_DRAW })),
      ],
    })
    this.arrays = [quads, ...this.near_.map((item) => item.command.vertexArray)]
    const quad = { ...base, vertexArray: quads, count: 4, instanceCount: trees.length, primitiveType: PrimitiveType.TRIANGLE_STRIP }
    this.far = [
      new DrawCommand({
        ...quad, shaderProgram: shadow,
        renderState: RenderState.fromCache({ depthTest: { enabled: true }, depthMask: false, blending: BlendingState.ALPHA_BLEND }),
      }),
      new DrawCommand({ ...quad, shaderProgram: impostor, renderState: opaque }),
    ]
  }

  update(frameState: any): void {
    if (!frameState.passes.render) return
    const { camera, commandList } = frameState
    Matrix4.multiplyByPoint(this.toLocal, camera.positionWC, this.eye)
    Matrix4.multiplyByPointAsVector(this.toLocal, camera.directionWC, this.look)
    const place = new Float32Array(this.data), source = new Uint8Array(this.data)
    commandList.push(this.far[0])
    for (const { command, buffer, trees, staging } of this.near_) {
      let count = 0
      for (const i of trees) {
        const x = place[i * 8] - this.eye.x, y = place[i * 8 + 1] - this.eye.y, z = place[i * 8 + 2] - this.eye.z
        const distance = Math.hypot(x, y, z)
        if (distance > this.near) continue
        // 视线外的不画；近处放宽，避免树冠在画面边缘突然消失。
        if (distance > 35 && x * this.look.x + y * this.look.y + z * this.look.z < distance * 0.62) continue
        staging.set(source.subarray(i * STRIDE, (i + 1) * STRIDE), count * STRIDE)
        if (++count === NEAR_LIMIT) break
      }
      if (count === 0) continue
      buffer.copyFromArrayView(staging.subarray(0, count * STRIDE))
      command.instanceCount = count
      commandList.push(command)
    }
    commandList.push(this.far[1])
  }

  isDestroyed(): boolean { return this.destroyed }

  destroy(): void {
    this.destroyed = true
    for (const item of [...this.arrays, ...this.programs]) item.destroy()
  }
}
