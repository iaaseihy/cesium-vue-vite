export type Rgb = readonly [number, number, number]
export type ForestMix = 'mixed' | 'conifer' | 'broadleaf'

/** 顺序与烘焙出的树种编号一致。 */
export const SPECIES = ['spruce', 'pine', 'oak', 'ash', 'birch', 'bush'] as const
export type Species = (typeof SPECIES)[number]

export interface Site {
  /** 影像颜色，0 至 255；没有影像时不传。 */
  color?: Rgb
  altitude: number
  /** 坡度，单位度。 */
  slope: number
  /** 0 至 1 的平滑起伏，让同一树种成片出现。 */
  clump: number
}

const clamp = (value: number) => Math.min(1, Math.max(0, value))
const smoothstep = (from: number, to: number, value: number) => {
  const t = clamp((value - from) / (to - from))
  return t * t * (3 - 2 * t)
}
const luminance = ([r, g, b]: Rgb) => 0.3 * r + 0.59 * g + 0.11 * b

/** 影像颜色像植被的程度，0 至 1。水面偏蓝，道路和屋顶接近灰色或很亮，都接近 0。 */
export function vegetationScore(color: Rgb): number {
  const [r, g, b] = color
  const sum = Math.max(r + g + b, 1)
  const green = smoothstep(0.015, 0.09, (2 * g - r - b) / sum)
  const water = smoothstep(0.02, 0.09, (b - Math.min(r, g)) / sum)
  const bright = smoothstep(115, 190, luminance(color))
  // 背阴山坡几乎没有颜色，但足够暗又不偏蓝，仍算林地。
  const shaded = (1 - smoothstep(38, 70, luminance(color))) * 0.75
  return Math.max(green, shaded) * (1 - water) * (1 - bright)
}

/** 各树种的相对比例。越高越陡针叶越多，浅色草坡和林线附近灌木越多。 */
export function speciesWeights(site: Site, mix: ForestMix, treeLine: number): Record<Species, number> {
  const { altitude, slope, clump } = site
  const light = site.color ? smoothstep(70, 135, luminance(site.color)) : 0.2
  const shrub = clamp(0.10 + light * 0.45 + smoothstep(treeLine - 350, treeLine, altitude) * 0.7)
  const natural = clamp(0.30 + (altitude - 1100) / 2400 + slope / 150 + (clump - 0.5) * 1.3)
  const conifer = mix === 'conifer' ? 1 : mix === 'broadleaf' ? 0 : natural
  const spruce = clamp(0.35 + (altitude - 1500) / 2200 + (clump - 0.5) * 0.5)
  const trees = 1 - shrub, broad = trees * (1 - conifer)
  const birch = 0.14 + 0.22 * smoothstep(0.55, 0.8, clump)
  return {
    spruce: trees * conifer * spruce, pine: trees * conifer * (1 - spruce),
    oak: broad * (1 - birch) * 0.52, ash: broad * (1 - birch) * 0.48, birch: broad * birch,
    bush: shrub,
  }
}

/** roll 为 0 至 1 的随机数，返回树种编号。 */
export function pickSpecies(site: Site, mix: ForestMix, treeLine: number, roll: number): number {
  const weights = speciesWeights(site, mix, treeLine)
  let rest = roll * SPECIES.reduce((sum, name) => sum + weights[name], 0)
  const index = SPECIES.findIndex((name) => (rest -= weights[name]) < 0)
  return index < 0 ? SPECIES.length - 1 : index
}
