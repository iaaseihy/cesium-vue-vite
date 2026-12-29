import os

os.chdir('/workspace/project/cesium-vue-vite')
F = 'src/cesium/features/forest/'


def edit(path, pairs):
    s = open(path, encoding='utf8').read()
    for a, b, *n in pairs:
        assert s.count(a) == (n[0] if n else 1), (path, s.count(a), a[:80])
        s = s.replace(a, b)
    open(path, 'w', encoding='utf8').write(s)


def write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, 'w', encoding='utf8').write(text)


write('src/cesium/lib/loadBitmap.ts', '''/** 读取贴图。WebGL 上传 ImageBitmap 时不会翻转，需要上下翻转的在解码时处理。 */
export async function loadBitmap(url: string, signal: AbortSignal, imageOrientation: ImageOrientation = 'from-image'): Promise<ImageBitmap> {
  const response = await fetch(url, { signal })
  if (!response.ok) throw new Error(`贴图加载失败（${response.status}），请刷新重试`)
  return createImageBitmap(await response.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none', imageOrientation })
}
''')
s = open('src/cesium/features/clouds/textures.ts', encoding='utf8').read()
i = s.index('/** WebGL 上传 ImageBitmap')
j = s.index('/** 图片上半是主体形状')
s = s[:i] + s[j:]
s = s.replace("} from 'cesium'\n", "} from 'cesium'\nimport { loadBitmap } from '@/cesium/lib/loadBitmap'\n", 1).replace("noise.webp', signal, 'from-image')", "noise.webp', signal)")
open('src/cesium/features/clouds/textures.ts', 'w', encoding='utf8').write(s)

edit('src/cesium/engine/cesium-internals.d.ts', [
    ('  export const Texture: any\n', '  export const Buffer: any\n  export const BufferUsage: any\n  export const Texture: any\n')])
edit(F + 'Forest.ts', [('near_', 'nearSets', 5)])
edit(F + 'shaders.ts', [
    ('const SHADE = /* glsl */ `\n', '''const SHADE = /* glsl */ `
float mipLevel(vec2 texels) {
  vec2 dx = dFdx(texels), dy = dFdy(texels);
  return max(0.5 * log2(max(max(dot(dx, dx), dot(dy, dy)), 1e-6)), 0.0);
}
'''),
    ('''  float level = leaf ? max(textureQueryLodSafe(v_st * 1024.0), 0.0) : 0.0;
  if (texel.a * (1.0 + level * 0.25) < 0.45) discard;''', '''  if (texel.a * (1.0 + mipLevel(v_st * 1024.0) * 0.25) < 0.45) discard;'''),
    ('''}`.replace('void main() {', `float textureQueryLodSafe(vec2 texels) {
  vec2 dx = dFdx(texels), dy = dFdy(texels);
  return 0.5 * log2(max(max(dot(dx, dx), dot(dy, dy)), 1e-6));
}
void main() {`)''', '}`'),
    ('  if (1.0 - dither() > 1.0 - v_cell.w) discard;\n  vec2 dx = dFdx(v_corner) * 128.0, dy = dFdy(v_corner) * 128.0;\n  float level = clamp(0.5 * log2(max(max(dot(dx, dx), dot(dy, dy)), 1e-6)), 0.0, 4.0);',
     '  if (dither() < v_cell.w) discard;\n  float level = min(mipLevel(v_corner * 128.0), 4.0);'),
])

write('src/lib/landCover.ts', '''const clamp01 = (value: number) => Math.min(1, Math.max(0, value))

/** 影像颜色（0 至 255）像植被的程度，0 至 1。水面偏蓝，道路和屋顶偏灰偏亮，都会得到低分。 */
export function vegetationScore(red: number, green: number, blue: number): number {
  const sum = red + green + blue
  if (sum === 0) return 0
  const greenness = clamp01(((2 * green - red - blue) / sum - 0.02) / 0.08)
  const notWater = clamp01(((green - blue) / sum - 0.012) / 0.03)
  const dark = clamp01((0.52 - sum / 765) / 0.14)
  return greenness * notWater * dark
}
''')
write('tests/landCover.test.ts', '''import { describe, expect, it } from 'vitest'
import { vegetationScore } from '@/lib/landCover'

describe('vegetationScore', () => {
  it('林地得高分', () => {
    expect(vegetationScore(52, 70, 40)).toBeGreaterThan(0.9)
    expect(vegetationScore(30, 40, 26)).toBeGreaterThan(0.9)
  })
  it('水面、道路、屋顶、云和无数据得低分', () => {
    for (const color of [[62, 86, 88], [140, 138, 132], [190, 120, 100], [240, 242, 245], [0, 0, 0]] as const) {
      expect(vegetationScore(...color)).toBeLessThan(0.1)
    }
  })
})
''')

write(F + 'index.ts', '''import { Cartesian3, HeadingPitchRoll, Matrix4, Math as CesiumMath, Transforms } from 'cesium'
import { beijingTime } from '@/cesium/lib/beijingTime'
import { drawPolygon } from '@/cesium/tools/drawPolygon'
import type { FeatureSetup } from '@/cesium/types'
import { formatNumber } from '@/lib/format'
import { squareRing, toRing, type LngLat } from '@/lib/geo'
import { loadForestAssets } from './assets'
import { Forest } from './Forest'
import { plantForest, type PlantOptions, type Planting } from './plant'

const EYE_HEIGHT = 3.2

const setup: FeatureSetup = async (ctx, params) => {
  const { scene, viewer } = ctx
  const { context } = scene as any
  const assets = await ctx.guard(loadForestAssets(context, ctx.signal), (value) => value.destroy())
  ctx.onDispose(() => assets.destroy())
  ctx.set(scene.globe, 'enableLighting', true)
  ctx.set(viewer.clock, 'currentTime', beijingTime(params.hour))

  let ring: LngLat[] = squareRing(103.571, 30.906, 0.0075)
  let forest: Forest | undefined
  let planting: Planting | undefined
  let generation = 0
  const remove = () => { if (forest) scene.primitives.remove(forest); forest = undefined }
  ctx.onDispose(remove)
  ctx.onDispose(() => viewer.camera.cancelFlight())

  const plant = async () => {
    const current = ++generation
    const next = await ctx.guard(plantForest(viewer, ring, params as PlantOptions))
    if (current !== generation) return
    remove()
    planting = next
    forest = scene.primitives.add(new Forest(context, assets, next.trees, next.modelMatrix)) as Forest
    forest.wind = params.wind
    // 株距小时缩短实体树的距离，保证数量不超过上限。
    forest.near = Math.min(150, params.spacing * 11)
    ctx.report([
      { label: '树木', value: `${formatNumber(next.trees.length)} 棵` },
      { label: '不适合种植', value: `${formatNumber(next.skipped)} 处` },
    ])
  }

  await plant()
  const started = performance.now()
  ctx.listen(scene.preUpdate, () => { if (forest) forest.time = (performance.now() - started) / 1000 })
  let pending = 0
  ctx.onDispose(() => clearTimeout(pending))
  return {
    onParam(key, value) {
      if (key === 'wind') { if (forest) forest.wind = value as number; return }
      if (key === 'hour') { viewer.clock.currentTime = beijingTime(value as number); return }
      clearTimeout(pending)
      pending = window.setTimeout(() => plant().catch((error) => {
        if (!ctx.signal.aborted) ctx.report([{ label: '没有重新种植', value: error.message }])
      }), 250)
    },
    actions: {
      async draw() {
        ring = toRing(await ctx.guard(drawPolygon(ctx)))
        await plant()
      },
      enter() {
        const { trees, modelMatrix } = planting!
        const flat = (p: Cartesian3) => p.x * p.x + p.y * p.y
        const nearest = trees.reduce((a, b) => (flat(b.position) < flat(a.position) ? b : a)).position
        // 站在离中心最近的树旁边，朝太阳的侧面看，明暗层次最好。
        const local = new Cartesian3(nearest.x + params.spacing * 0.5, nearest.y - params.spacing * 0.5, nearest.z + EYE_HEIGHT)
        const destination = Matrix4.multiplyByPoint(modelMatrix, local, new Cartesian3())
        const orientation = new HeadingPitchRoll(CesiumMath.toRadians(params.hour < 12 ? 30 : 330), CesiumMath.toRadians(4), 0)
        viewer.camera.flyTo({ destination, orientation, duration: 3, endTransform: Matrix4.IDENTITY, maximumHeight: undefined })
        void Transforms
      },
    },
  }
}

export default setup
''')
# 上面多余的占位去掉。
edit(F + 'index.ts', [
    ("import { Cartesian3, HeadingPitchRoll, Matrix4, Math as CesiumMath, Transforms } from 'cesium'", "import { Cartesian3, Matrix4, Math as CesiumMath } from 'cesium'"),
    ('''        const orientation = new HeadingPitchRoll(CesiumMath.toRadians(params.hour < 12 ? 30 : 330), CesiumMath.toRadians(4), 0)
        viewer.camera.flyTo({ destination, orientation, duration: 3, endTransform: Matrix4.IDENTITY, maximumHeight: undefined })
        void Transforms
''', '''        viewer.camera.flyTo({
          destination, duration: 3,
          orientation: { heading: CesiumMath.toRadians(params.hour < 12 ? 30 : 330), pitch: CesiumMath.toRadians(4), roll: 0 },
        })
'''),
])
write(F + 'meta.ts', '''import type { FeatureMeta } from '@/cesium/types'

const meta: FeatureMeta = {
  id: 'forest',
  title: '自动植被',
  category: 'environment',
  summary: '识别卫星影像里的林地，按坡度和海拔种出混交林，可以一直走进树下。',
  view: { lng: 103.571, lat: 30.893, height: 1750, heading: 0, pitch: -28 },
  params: {
    hour: { type: 'range', label: '北京时间', min: 5, max: 21, step: 0.25, default: 9, unit: '时' },
    mix: {
      type: 'select', label: '树种', default: 'mixed',
      options: [{ label: '混交林', value: 'mixed' }, { label: '针叶林', value: 'conifer' }, { label: '阔叶林', value: 'broadleaf' }],
    },
    spacing: { type: 'range', label: '平均株距', min: 6, max: 30, step: 1, default: 8, unit: 'm' },
    followImagery: { type: 'toggle', label: '只种在有植被处', default: true },
    maxSlope: { type: 'range', label: '最大坡度', min: 10, max: 70, step: 1, default: 55, unit: '°' },
    maxAltitude: { type: 'range', label: '林线高度', min: 500, max: 5000, step: 50, default: 4000, unit: 'm' },
    wind: { type: 'range', label: '风力', min: 0, max: 3, step: 0.1, default: 1 },
    seed: { type: 'range', label: '随机种子', min: 1, max: 99, step: 1, default: 7 },
  },
  actions: [{ id: 'enter', label: '走进树林', primary: true }, { id: 'draw', label: '圈选种植范围' }],
}

export default meta
''')
if os.path.exists(F + 'treeGlb.ts'):
    os.remove(F + 'treeGlb.ts')
