import { PixelFormat, Sampler, Texture, TextureMagnificationFilter, TextureMinificationFilter, TextureWrap } from 'cesium'
import { loadBitmap } from '@/cesium/lib/loadBitmap'
import { CATALOG } from './catalog'

const BASE = '/textures/forest/'
const VERTEX_BYTES = 28
const IMAGES = ['leaves', 'impostor-color', 'impostor-normal', 'bark-oak', 'bark-pine', 'bark-birch'] as const

export interface Mesh { vertices: Uint8Array; indices: Uint16Array }
export interface SpeciesAsset { height: number; radius: number; crown: number; bark: unknown; near: Mesh; middle: Mesh }
export interface ForestAssets {
  species: SpeciesAsset[]
  leaves: unknown
  impostors: unknown
  normals: unknown
  destroy(): void
}

async function loadMeshes(signal: AbortSignal): Promise<ArrayBuffer> {
  const response = await fetch(`${BASE}trees.bin`, { signal })
  if (!response.ok) throw new Error(`树木模型加载失败（${response.status}），请刷新重试`)
  return response.arrayBuffer()
}

function createTexture(context: unknown, source: ImageBitmap) {
  const texture = new Texture({ context, source, pixelFormat: PixelFormat.RGBA })
  texture.generateMipmap()
  texture.sampler = new Sampler({
    wrapS: TextureWrap.REPEAT, wrapT: TextureWrap.REPEAT, maximumAnisotropy: 4,
    minificationFilter: TextureMinificationFilter.LINEAR_MIPMAP_LINEAR, magnificationFilter: TextureMagnificationFilter.LINEAR,
  })
  source.close()
  return texture
}

export async function loadForestAssets(context: unknown, signal: AbortSignal): Promise<ForestAssets> {
  // 颜色先乘透明度再生成多级纹理，否则缩小后树冠边缘会发黑；着色器里再除回来。
  const [data, ...images] = await Promise.all([
    loadMeshes(signal), ...IMAGES.map((name) => loadBitmap(`${BASE}${name}.webp`, signal, { premultiplyAlpha: 'premultiply' })),
  ])
  const textures = images.map((source) => createTexture(context, source))
  const texture = (name: (typeof IMAGES)[number]) => textures[IMAGES.indexOf(name)]
  const mesh = (item: { vertexOffset: number; vertexCount: number; indexOffset: number; indexCount: number }): Mesh => ({
    vertices: new Uint8Array(data, item.vertexOffset, item.vertexCount * VERTEX_BYTES),
    indices: new Uint16Array(data, item.indexOffset, item.indexCount),
  })
  return {
    species: CATALOG.map(({ height, radius, crown, bark, near, middle }) => ({
      height, radius, crown, bark: texture(`bark-${bark}`), near: mesh(near), middle: mesh(middle),
    })),
    leaves: texture('leaves'), impostors: texture('impostor-color'), normals: texture('impostor-normal'),
    destroy() { for (const item of textures) item.destroy() },
  }
}
