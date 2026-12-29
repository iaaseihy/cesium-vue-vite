export interface TreeInstance { position: [number, number, number]; yaw: number; scale: number }

interface Mesh { positions: number[]; normals: number[]; colors: number[]; uvs: number[]; indices: number[] }

function cone(mesh: Mesh, y0: number, y1: number, r0: number, r1: number, color: number[], segments: number, treeHeight: number) {
  const start = mesh.positions.length / 3
  const slope = (r0 - r1) / (y1 - y0)
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), n = Math.hypot(1, slope)
    for (const [y, r, shade] of [[y0, r0, 0.62], [y1, r1, 1]]) {
      mesh.positions.push(c * r, y, s * r)
      mesh.normals.push(c / n, slope / n, s / n)
      mesh.colors.push(color[0] * shade, color[1] * shade, color[2] * shade, 1)
      mesh.uvs.push(0, y / treeHeight)
    }
    if (i < segments) {
      const k = start + i * 2
      mesh.indices.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)
    }
  }
}

/** 生成带 EXT_mesh_gpu_instancing 的针叶树 GLB。uv.y 存归一化树高，供风动着色器使用。局部坐标为 glTF 的 Y-up。 */
export function createForestGlb(instances: readonly TreeInstance[]): Uint8Array<ArrayBuffer> {
  const mesh: Mesh = { positions: [], normals: [], colors: [], uvs: [], indices: [] }
  cone(mesh, 0, 3, 0.35, 0.22, [0.2, 0.12, 0.07], 6, 14)
  cone(mesh, 2, 7.5, 3.1, 0.7, [0.05, 0.16, 0.06], 9, 14)
  cone(mesh, 5.2, 10.8, 2.4, 0.45, [0.06, 0.19, 0.07], 9, 14)
  cone(mesh, 8.6, 14, 1.6, 0, [0.08, 0.23, 0.08], 9, 14)

  const translation = new Float32Array(instances.length * 3)
  const rotation = new Float32Array(instances.length * 4)
  const scale = new Float32Array(instances.length * 3)
  instances.forEach((tree, i) => {
    translation.set(tree.position, i * 3)
    rotation.set([0, Math.sin(tree.yaw / 2), 0, Math.cos(tree.yaw / 2)], i * 4)
    scale.fill(tree.scale, i * 3, i * 3 + 3)
  })

  const chunks: Uint8Array[] = []
  const bufferViews: object[] = []
  const accessors: object[] = []
  let byteLength = 0
  const add = (array: Float32Array | Uint16Array, type: string, size: number, target?: number) => {
    const bytes = new Uint8Array(array.buffer)
    bufferViews.push({ buffer: 0, byteOffset: byteLength, byteLength: bytes.length, ...(target && { target }) })
    const bounds = type === 'VEC3' && {
      min: [0, 1, 2].map((k) => (array as Float32Array).reduce((m, v, i) => (i % 3 === k ? Math.min(m, v) : m), Infinity)),
      max: [0, 1, 2].map((k) => (array as Float32Array).reduce((m, v, i) => (i % 3 === k ? Math.max(m, v) : m), -Infinity)),
    }
    accessors.push({ bufferView: bufferViews.length - 1, componentType: array instanceof Uint16Array ? 5123 : 5126, count: array.length / size, type, ...bounds })
    const padded = new Uint8Array(Math.ceil(bytes.length / 4) * 4)
    padded.set(bytes)
    chunks.push(padded)
    byteLength += padded.length
    return accessors.length - 1
  }
  const attributes = {
    POSITION: add(new Float32Array(mesh.positions), 'VEC3', 3, 34962),
    NORMAL: add(new Float32Array(mesh.normals), 'VEC3', 3, 34962),
    COLOR_0: add(new Float32Array(mesh.colors), 'VEC4', 4, 34962),
    TEXCOORD_0: add(new Float32Array(mesh.uvs), 'VEC2', 2, 34962),
  }
  const indices = add(new Uint16Array(mesh.indices), 'SCALAR', 1, 34963)
  const instancing = { TRANSLATION: add(translation, 'VEC3', 3), ROTATION: add(rotation, 'VEC4', 4), SCALE: add(scale, 'VEC3', 3) }

  const json = new TextEncoder().encode(JSON.stringify({
    asset: { version: '2.0' }, extensionsUsed: ['EXT_mesh_gpu_instancing'], extensionsRequired: ['EXT_mesh_gpu_instancing'],
    scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, extensions: { EXT_mesh_gpu_instancing: { attributes: instancing } } }],
    meshes: [{ primitives: [{ attributes, indices, material: 0 }] }],
    materials: [{ doubleSided: true, pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: 1 } }],
    buffers: [{ byteLength }], bufferViews, accessors,
  }))
  const jsonLength = Math.ceil(json.length / 4) * 4
  const glb = new Uint8Array(12 + 8 + jsonLength + 8 + byteLength)
  const view = new DataView(glb.buffer)
  const header = [0x46546c67, 2, glb.length, jsonLength, 0x4e4f534a]
  header.forEach((value, i) => view.setUint32(i * 4, value, true))
  glb.fill(0x20, 20, 20 + jsonLength)
  glb.set(json, 20)
  view.setUint32(20 + jsonLength, byteLength, true)
  view.setUint32(24 + jsonLength, 0x004e4942, true)
  let offset = 28 + jsonLength
  for (const chunk of chunks) { glb.set(chunk, offset); offset += chunk.length }
  return glb
}
