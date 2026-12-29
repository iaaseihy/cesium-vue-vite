import {
  PixelDatatype, PixelFormat, Sampler, Texture, Texture3D, TextureMagnificationFilter, TextureMinificationFilter, TextureWrap,
} from 'cesium'
import { loadBitmap } from '@/cesium/lib/loadBitmap'

const SIZE = 128
const COLUMNS = 16

/** 图片上半是主体形状，下半是边缘细节，各由 128 张 128×128 切片按 16 列排成。 */
function toVolume(bitmap: ImageBitmap): Uint8Array {
  const { width, height } = bitmap
  const canvas = new OffscreenCanvas(width, height)
  const context = canvas.getContext('2d', { willReadFrequently: true })!
  context.drawImage(bitmap, 0, 0)
  const pixels = context.getImageData(0, 0, width, height).data
  const volume = new Uint8Array(SIZE ** 3 * 2)
  let target = 0
  for (let z = 0; z < SIZE; z++) {
    const left = (z % COLUMNS) * SIZE, top = Math.floor(z / COLUMNS) * SIZE
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      const source = ((top + y) * width + left + x) * 4
      volume[target++] = pixels[source]
      volume[target++] = pixels[source + (height / 2) * width * 4]
    }
  }
  return volume
}

/** 三维噪声和全球云量图。两者都带多级纹理，远处取平均值，画面才不会闪烁。 */
export async function loadCloudTextures(context: unknown, signal: AbortSignal) {
  const [noiseImage, coverImage] = await Promise.all([
    loadBitmap('/textures/clouds/noise.webp', signal), loadBitmap('/textures/clouds/cover.webp', signal, { imageOrientation: 'flipY' }),
  ])
  const filter = {
    minificationFilter: TextureMinificationFilter.LINEAR_MIPMAP_LINEAR, magnificationFilter: TextureMagnificationFilter.LINEAR,
  }
  const noise = new Texture3D({
    context, width: SIZE, height: SIZE, depth: SIZE, flipY: false,
    pixelFormat: PixelFormat.RG, pixelDatatype: PixelDatatype.UNSIGNED_BYTE,
    source: { width: SIZE, height: SIZE, depth: SIZE, arrayBufferView: toVolume(noiseImage) },
  })
  noise.generateMipmap()
  noise.sampler = new Sampler({ wrapS: TextureWrap.REPEAT, wrapT: TextureWrap.REPEAT, wrapR: TextureWrap.REPEAT, ...filter })
  const cover = new Texture({ context, source: coverImage, pixelFormat: PixelFormat.RGBA })
  cover.generateMipmap()
  cover.sampler = new Sampler({ wrapS: TextureWrap.REPEAT, wrapT: TextureWrap.CLAMP_TO_EDGE, ...filter })
  noiseImage.close()
  coverImage.close()
  return { noise, cover, destroy() { noise.destroy(); cover.destroy() } }
}
