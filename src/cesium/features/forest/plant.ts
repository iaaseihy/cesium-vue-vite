import { Cartesian3, Cartographic, Matrix4, Transforms, sampleTerrainMostDetailed, type Viewer } from 'cesium'
import { formatNumber } from '@/lib/format'
import { METERS_PER_DEGREE, distanceToRing, type LngLat } from '@/lib/geo'
import { SPECIES, pickSpecies, vegetationScore, type ForestMix } from '@/lib/landCover'
import { mulberry32, scatter } from '@/lib/scatter'
import { readImagery } from './imagery'
import type { Tree } from './instances'

export const MAX_TREES = 60000
/** 在每棵树东侧、北侧这么远处各多采一个高程，用来算坡度。 */
const SLOPE_STEP = 6
/** 离边界这么近（米）开始逐渐变稀，范围边缘才不像刀切。 */
const EDGE_FADE = 60
/** 统计周围有多少棵树时用的格子边长（米）。 */
const CROWD_CELL = 24

export interface PlantOptions {
  spacing: number
  seed: number
  followImagery: boolean
  maxSlope: number
  maxAltitude: number
  mix: ForestMix
}

export interface Planting { trees: Tree[]; modelMatrix: Matrix4; candidates: number }

/** 平滑的低频起伏，用来让同一树种成片出现。 */
const clumpAt = (x: number, y: number) =>
  0.5 + 0.25 * Math.sin(x * 0.021 + Math.sin(y * 0.013) * 2) + 0.25 * Math.sin(y * 0.027 + Math.sin(x * 0.017) * 2)

/** 按周围树木的数量设置遮挡，林子中间的树干和下层枝叶因此更暗。 */
function markCrowd(trees: Tree[], spacing: number): void {
  const key = ({ x, y }: Cartesian3) => `${Math.round(x / CROWD_CELL)},${Math.round(y / CROWD_CELL)}`
  const counts = new Map<string, number>()
  for (const { position } of trees) counts.set(key(position), (counts.get(key(position)) ?? 0) + 1)
  const full = (CROWD_CELL / Math.max(spacing, 9)) ** 2
  for (const tree of trees) tree.crowd = Math.min(1, counts.get(key(tree.position))! / full) * 0.9
}

export async function plantForest(viewer: Viewer, ring: readonly LngLat[], options: PlantOptions): Promise<Planting> {
  const candidates = scatter(ring, options.spacing, options.seed)
  if (candidates.length > MAX_TREES) {
    throw new Error(`该范围需要 ${formatNumber(candidates.length)} 棵树，超过上限 ${formatNumber(MAX_TREES)}，请增大株距或缩小范围`)
  }
  const colorAt = options.followImagery ? await readImagery(viewer, ring) : undefined
  const random = mulberry32(options.seed + 1)
  const spots = candidates.flatMap(([lng, lat]) => {
    if (random() > distanceToRing(lng, lat, ring) / EDGE_FADE) return []
    const color = colorAt?.(lng, lat)
    // 按概率稀疏下去，林缘才自然。
    if (color && vegetationScore(color) < 0.1 + random() * 0.5) return []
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
    const altitude = at.height ?? 0
    const normal = Cartesian3.normalize(new Cartesian3(
      (altitude - (samples[i * 3 + 1].height ?? 0)) / SLOPE_STEP, (altitude - (samples[i * 3 + 2].height ?? 0)) / SLOPE_STEP, 1), new Cartesian3())
    const slope = (Math.acos(normal.z) * 180) / Math.PI
    if (slope > options.maxSlope || altitude > options.maxAltitude) return []

    const position = Matrix4.multiplyByPoint(toLocal, Cartographic.toCartesian(at), new Cartesian3())
    // 树根往下埋一点，斜坡上才不会悬空。
    position.z -= 0.25 + (1 - normal.z) * 1.5
    const site = { color, altitude, slope, clump: clumpAt(position.x, position.y) }
    const species = pickSpecies(site, options.mix, options.maxAltitude, random())
    // 向影像原本的色调靠拢，树和地面才像同一处。
    const sum = color ? Math.max(color[0] + color[1] + color[2], 1) : 1
    const warm = color ? Math.min(0.07, Math.max(-0.05, (color[0] / sum - 0.33) * 0.9)) : 0
    const light = 0.40 + random() * 0.17
    const stunted = Math.min(1, Math.max(0.55, (options.maxAltitude - altitude) / 500))
    const isBush = SPECIES[species] === 'bush'
    return [{
      position, species, yaw: random() * Math.PI * 2, crowd: 0,
      scale: isBush ? 0.7 + random() * 1.1 : (0.55 + random() ** 1.4 * 0.75) * stunted,
      tint: [light + warm + (random() - 0.5) * 0.06, light, light - 0.02 + (random() - 0.5) * 0.05],
      normal: [normal.x, normal.y, normal.z],
    }]
  })
  if (trees.length === 0) throw new Error('这片范围的坡度或海拔都超过了限制。请调高上限，或换个位置')
  markCrowd(trees, options.spacing)
  return { trees, modelMatrix, candidates: candidates.length }
}
