import os

os.chdir('/workspace/project/cesium-vue-vite')
D = 'src/cesium/features/clouds/'
open(D + 'textures.ts', 'w', encoding='utf8').write('''import {
  PixelDatatype, PixelFormat, Sampler, Texture, Texture3D, TextureMagnificationFilter, TextureMinificationFilter, TextureWrap,
} from 'cesium'

const SIZE = 128
const COLUMNS = 16

async function loadBitmap(url: string, signal: AbortSignal): Promise<ImageBitmap> {
  const response = await fetch(url, { signal })
  if (!response.ok) throw new Error(`云层贴图加载失败（${response.status}），请刷新重试`)
  return createImageBitmap(await response.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })
}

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
    loadBitmap('/textures/clouds/noise.webp', signal), loadBitmap('/textures/clouds/cover.webp', signal),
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
''')
open(D + 'index.ts', 'w', encoding='utf8').write('''import {
  Cartesian2, Cartesian3, Ellipsoid, PostProcessStage, PostProcessStageComposite, PostProcessStageSampleMode, type PerspectiveFrustum,
} from 'cesium'
import type { FeatureSetup } from '@/cesium/types'
import { COMPOSITE, MARCH } from './shader'
import { loadCloudTextures } from './textures'

const STEPS: Record<string, number> = { low: 40, medium: 64, high: 104 }

const setup: FeatureSetup = async (ctx, params) => {
  const { scene } = ctx
  const textures = await ctx.guard(loadCloudTextures((scene as any).context, ctx.signal), (value) => value.destroy())
  ctx.onDispose(() => textures.destroy())

  const radii = Ellipsoid.WGS84.radii
  const top = () => params.base + params.thickness
  const inverseRadii = (h: number) => new Cartesian3(1 / (radii.x + h), 1 / (radii.y + h), 1 / (radii.z + h))
  const shellC = (h: number) => {
    const p = scene.camera.positionWC
    return (p.x / (radii.x + h)) ** 2 + (p.y / (radii.y + h)) ** 2 + (p.z / (radii.z + h)) ** 2 - 1
  }
  const started = performance.now()
  const march = new PostProcessStage({
    name: 'lab_clouds_march',
    fragmentShader: MARCH,
    textureScale: 0.5,
    uniforms: {
      u_noise: () => textures.noise,
      u_cover: () => textures.cover,
      u_invRadiiBase: () => inverseRadii(params.base),
      u_invRadiiTop: () => inverseRadii(top()),
      u_shellC: () => new Cartesian2(shellC(params.base), shellC(top())),
      u_thickness: () => params.thickness,
      u_coverage: () => params.coverage,
      u_density: () => params.density,
      u_time: () => ((performance.now() - started) / 1000) * params.wind,
      u_steps: () => STEPS[params.quality],
      u_pixelAngle: () => (2 * Math.tan((scene.camera.frustum as PerspectiveFrustum).fovy! / 2)) / (scene.drawingBufferHeight * 0.5),
      u_cameraHeight: () => scene.camera.positionCartographic.height,
    },
  })
  const composite = new PostProcessStage({
    name: 'lab_clouds_composite',
    fragmentShader: COMPOSITE,
    sampleMode: PostProcessStageSampleMode.LINEAR,
    uniforms: { u_clouds: march.name },
  })
  ctx.addPostProcess(new PostProcessStageComposite({
    name: 'lab_clouds', stages: [march, composite], inputPreviousStageTexture: false,
  }))
}

export default setup
''')
s = open(D + 'meta.ts', encoding='utf8').read()
a = s.index("    steps: {")
b = s.index("\n", a)
s = s[:a] + '''    quality: {
      type: 'select', label: '画质', default: 'medium',
      options: [{ label: '流畅', value: 'low' }, { label: '标准', value: 'medium' }, { label: '精细', value: 'high' }],
    },''' + s[b:]
s = s.replace("从太空一直飞进云层，云随太阳方向变亮变暗。", "真实的全球云图，从太空一直飞进云层，云会在地面投下影子。")
open(D + 'meta.ts', 'w', encoding='utf8').write(s)
if os.path.exists(D + 'noise.ts'):
    os.remove(D + 'noise.ts')
