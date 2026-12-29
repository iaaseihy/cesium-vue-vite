import { PixelFormat, Sampler, Texture, TextureMagnificationFilter, TextureMinificationFilter, TextureWrap } from 'cesium'
import { loadBitmap } from '@/cesium/lib/loadBitmap'

const BASE = '/textures/forest/'
const VERTEX_BYTES = 28

/** trees.bin 的目录：height 树高，radius 远景贴图半径，crown 树冠半径，单位米。顺序就是树种编号。 */
const CATALOG = [
  { height: 17, radius: 8.5, crown: 4.6, vertexOffset: 0, vertexCount: 9896, indexOffset: 277088, indexCount: 17472 },
  { height: 13, radius: 8.391, crown: 5.2, vertexOffset: 312032, vertexCount: 13520, indexOffset: 690592, indexCount: 23952 },
  { height: 15, radius: 10.843, crown: 6.4, vertexOffset: 738496, vertexCount: 14701, indexOffset: 1150124, indexCount: 27912 },
  { height: 2.6, radius: 2.774, crown: 1.4, vertexOffset: 1205948, vertexCount: 8464, indexOffset: 1442940, indexCount: 19494 },
]

export interface ForestAssets {
  species: { height: number; radius: number; crown: number; vertices: Uint8Array; indices: Uint16Array }[]
  leaves: unknown
  bark: unknown
  impostors: unknown
  destroy(): void
}

async function loadMeshes(signal: AbortSignal): Promise<ArrayBuffer> {
  const response = await fetch(`${BASE}trees.bin`, { signal })
  if (!response.ok) throw new Error(`树木模型加载失败（${response.status}），请刷新重试`)
  return response.arrayBuffer()
}

export async function loadForestAssets(context: unknown, signal: AbortSignal): Promise<ForestAssets> {
  const [data, ...images] = await Promise.all([
    loadMeshes(signal), ...['leaves', 'bark', 'impostors'].map((name) => loadBitmap(`${BASE}${name}.webp`, signal)),
  ])
  const [leaves, bark, impostors] = images.map((source) => {
    const texture = new Texture({ context, source, pixelFormat: PixelFormat.RGBA })
    texture.generateMipmap()
    texture.sampler = new Sampler({
      wrapS: TextureWrap.REPEAT, wrapT: TextureWrap.REPEAT, maximumAnisotropy: 4,
      minificationFilter: TextureMinificationFilter.LINEAR_MIPMAP_LINEAR, magnificationFilter: TextureMagnificationFilter.LINEAR,
    })
    source.close()
    return texture
  })
  return {
    species: CATALOG.map(({ vertexOffset, vertexCount, indexOffset, indexCount, ...size }) => ({
      ...size,
      vertices: new Uint8Array(data, vertexOffset, vertexCount * VERTEX_BYTES),
      indices: new Uint16Array(data, indexOffset, indexCount),
    })),
    leaves, bark, impostors,
    destroy() { for (const texture of [leaves, bark, impostors]) texture.destroy() },
  }
}
