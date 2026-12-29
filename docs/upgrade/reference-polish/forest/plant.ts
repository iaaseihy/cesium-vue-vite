import { Cartesian3, Cartographic, Matrix4, Transforms, sampleTerrainMostDetailed, type Viewer } from 'cesium'
import { METERS_PER_DEGREE, distanceToRing, type LngLat } from '@/lib/geo'
import { vegetationScore } from '@/lib/landCover'
import { mulberry32, scatter } from '@/lib/scatter'
import type { Tree } from './Forest'
import { readImagery } from './imagery'

const MAX_TREES = 60000
/** 在每棵树东侧、北侧这么远处各多采一个高程，用来算坡度。 */
const SLOPE_STEP = 6
/** 离边界这么近（米）开始逐渐变稀，范围边缘才不像刀切。 */
const EDGE_FADE = 60

export interface PlantOptions {
  spacing: number
  seed: number
  followImagery: boolean
  maxSlope: number
  maxAltitude: number
  mix: 'mixed' | 'conifer' | 'broadleaf'
}

export interface Planting { trees: Tree[]; modelMatrix: Matrix4; skipped: number }

/** 平滑的低频起伏，用来让同一树种成片出现。 */
const patch = (x: number, y: number) =>
  0.5 + 0.25 * Math.sin(x * 0.021 + Math.sin(y * 0.013) * 2) + 0.25 * Math.sin(y * 0.027 + Math.sin(x * 0.017) * 2)

function pickSpecies(mix: PlantOptions['mix'], conifer: number, roll: number): number {
  if (roll > 0.93) return 3
  if (mix === 'conifer') return 0
  if (mix === 'broadleaf' || roll > conifer) return roll * 97 % 1 > 0.5 ? 1 : 2
  return 0
}

export async function plantForest(viewer: Viewer, ring: readonly LngLat[], options: PlantOptions): Promise<Planting> {
  const candidates = scatter(ring, options.spacing, options.seed)
  if (candidates.length > MAX_TREES) {
    throw new Error(`范围太大，按当前株距要种 ${candidates.length.toLocaleString()} 棵，上限 ${MAX_TREES.toLocaleString()} 棵。请增大株距或缩小范围`)
  }
  const colorAt = options.followImagery ? await readImagery(viewer, ring) : undefined
  const random = mulberry32(options.seed + 1)
  const spots = candidates.flatMap(([lng, lat]) => {
    if (random() > distanceToRing(lng, lat, ring) / EDGE_FADE) return []
    const color = colorAt?.(lng, lat)
    // 边缘按概率稀疏下去，林缘才自然。
    if (color && vegetationScore(...color) < 0.15 + random() * 0.6) return []
    return [{ lng, lat, color }]
  })
  if (spots.length === 0) throw new Error('这片范围的影像里没有识别到植被。请换个位置，或关闭“只种在有植被处”')

  const step = SLOPE_STEP / METERS_PER_DEGREE
  const samples = await sampleTerrainMostDetailed(viewer.terrainProvider, spots.flatMap(({ lng, lat }) => [
    Cartographic.fromDegrees(lng, lat),
    Cartographic.fromDegrees(lng + step / Math.cos((lat * Math.PI) / 180), lat),
    Cartographic.fromDegrees(lng, lat + step),
  ]))
  const middle = ring.reduce(([x, y], p) => [x + p[0] / ring.length, y + p[1] / ring.length], [0, 0])
  const modelMatrix = Transforms.eastNorthUpToFixedFrame(Cartesian3.fromDegrees(middle[0], middle[1], samples[0].height ?? 0))
  const toLocal = Matrix4.inverseTransformation(modelMatrix, new Matrix4())

  const trees = spots.flatMap(({ color }, i): Tree[] => {
    const at = samples[i * 3]
    const height = at.height ?? 0
    const normal = Cartesian3.normalize(new Cartesian3(
      -((samples[i * 3 + 1].height ?? 0) - height) / SLOPE_STEP, -((samples[i * 3 + 2].height ?? 0) - height) / SLOPE_STEP, 1), new Cartesian3())
    const slope = (Math.acos(normal.z) * 180) / Math.PI
    if (slope > options.maxSlope || height > options.maxAltitude) return []

    const position = Matrix4.multiplyByPoint(toLocal, Cartographic.toCartesian(at), new Cartesian3())
    const conifer = Math.min(0.92, Math.max(0.08, (patch(position.x, position.y) - 0.35) * 1.6 + (height - 900) / 2500 + slope / 140))
    const species = pickSpecies(options.mix, conifer, random())
    // 向影像原本的色调靠拢，树和地面才像同一处。
    const sum = color ? Math.max(color[0] + color[1] + color[2], 1) : 1
    const warm = color ? Math.min(0.12, Math.max(-0.08, (color[0] / sum - 0.31) * 1.2)) : 0
    const light = (color ? 0.29 + Math.min(0.12, Math.max(0, sum / 765 - 0.12) * 0.7) : 0.35) + random() * 0.10
    return [{
      position, species, yaw: random() * Math.PI * 2,
      scale: 0.62 + random() ** 1.5 * 0.75,
      tint: [light + warm + (random() - 0.5) * 0.06, light, light - 0.03 + (random() - 0.5) * 0.04],
      normal: [normal.x, normal.y, normal.z],
    }]
  })
  if (trees.length === 0) throw new Error('这片范围的坡度或海拔都超过了限制。请调高上限，或换个位置')
  return { trees, modelMatrix, skipped: candidates.length - trees.length }
}
