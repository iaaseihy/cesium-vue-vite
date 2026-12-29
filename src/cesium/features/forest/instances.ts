import { Buffer, BufferUsage, ComponentDatatype, IndexDatatype, VertexArray, type Cartesian3 } from 'cesium'
import type { Mesh } from './assets'

export interface Tree {
  position: Cartesian3
  scale: number
  yaw: number
  species: number
  /** 0 至 1，0.5 为不变。 */
  tint: [number, number, number]
  /** 0 至 1，周围树木的密集程度。 */
  crowd: number
  normal: [number, number, number]
}

export const STRIDE = 32
export const LOCATIONS = { position: 0, corner: 0, normal: 1, st: 2, color: 3, a_place: 4, a_look: 5, a_tint: 6, a_ground: 7 }

export function packTrees(trees: readonly Tree[]): ArrayBuffer {
  const data = new ArrayBuffer(trees.length * STRIDE)
  const floats = new Float32Array(data), bytes = new Uint8Array(data), signed = new Int8Array(data)
  trees.forEach((tree, i) => {
    floats.set([tree.position.x, tree.position.y, tree.position.z, tree.scale, tree.yaw, tree.species], i * 8)
    ;[...tree.tint, tree.crowd].forEach((value, k) => { bytes[i * STRIDE + 24 + k] = Math.min(255, Math.max(0, Math.round(value * 255))) })
    tree.normal.forEach((value, k) => { signed[i * STRIDE + 28 + k] = Math.round(value * 127) })
  })
  return data
}

const instanceAttributes = (vertexBuffer: unknown) => {
  const shared = { vertexBuffer, strideInBytes: STRIDE, instanceDivisor: 1 }
  const { FLOAT, UNSIGNED_BYTE, BYTE } = ComponentDatatype
  return [
    { ...shared, index: LOCATIONS.a_place, componentsPerAttribute: 4, componentDatatype: FLOAT, offsetInBytes: 0 },
    { ...shared, index: LOCATIONS.a_look, componentsPerAttribute: 2, componentDatatype: FLOAT, offsetInBytes: 16 },
    { ...shared, index: LOCATIONS.a_tint, componentsPerAttribute: 4, componentDatatype: UNSIGNED_BYTE, offsetInBytes: 24, normalize: true },
    { ...shared, index: LOCATIONS.a_ground, componentsPerAttribute: 4, componentDatatype: BYTE, offsetInBytes: 28, normalize: true },
  ]
}

/** 一棵树的网格，加上每帧重写的实例缓冲。 */
export function createMeshArray(context: unknown, mesh: Mesh, limit: number) {
  const vertexBuffer = Buffer.createVertexBuffer({ context, typedArray: mesh.vertices, usage: BufferUsage.STATIC_DRAW })
  const instances = Buffer.createVertexBuffer({ context, sizeInBytes: limit * STRIDE, usage: BufferUsage.STREAM_DRAW })
  const shared = { vertexBuffer, strideInBytes: 28 }
  const { FLOAT, UNSIGNED_BYTE, BYTE } = ComponentDatatype
  const vertexArray = new VertexArray({
    context,
    attributes: [
      { ...shared, index: LOCATIONS.position, componentsPerAttribute: 3, componentDatatype: FLOAT, offsetInBytes: 0 },
      { ...shared, index: LOCATIONS.normal, componentsPerAttribute: 4, componentDatatype: BYTE, offsetInBytes: 12, normalize: true },
      { ...shared, index: LOCATIONS.st, componentsPerAttribute: 2, componentDatatype: FLOAT, offsetInBytes: 16 },
      { ...shared, index: LOCATIONS.color, componentsPerAttribute: 4, componentDatatype: UNSIGNED_BYTE, offsetInBytes: 24, normalize: true },
      ...instanceAttributes(instances),
    ],
    indexBuffer: Buffer.createIndexBuffer({ context, typedArray: mesh.indices, usage: BufferUsage.STATIC_DRAW, indexDatatype: IndexDatatype.UNSIGNED_SHORT }),
  })
  return { vertexArray, instances }
}

/** 每棵树一个四边形，远景贴图和影子共用。 */
export function createQuadArray(context: unknown, data: ArrayBuffer) {
  const corners = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])
  return new VertexArray({
    context,
    attributes: [
      {
        index: LOCATIONS.corner, componentsPerAttribute: 2, componentDatatype: ComponentDatatype.FLOAT,
        vertexBuffer: Buffer.createVertexBuffer({ context, typedArray: corners, usage: BufferUsage.STATIC_DRAW }),
      },
      ...instanceAttributes(Buffer.createVertexBuffer({ context, typedArray: new Uint8Array(data), usage: BufferUsage.STATIC_DRAW })),
    ],
  })
}
