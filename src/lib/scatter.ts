import { METERS_PER_DEGREE, pointInRing, ringBounds, type LngLat } from './geo'

/** 可复现的伪随机数：同一 seed 每次得到同一片森林。 */
export function mulberry32(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** 抖动网格撒点：抖动幅度 ±35%，因此任意两点间距不小于 spacing 的 30%。 */
export function scatter(ring: readonly LngLat[], spacing: number, seed: number): LngLat[] {
  const random = mulberry32(seed)
  const { west, east, south, north } = ringBounds(ring)
  const dy = spacing / METERS_PER_DEGREE
  const dx = dy / Math.cos((((south + north) / 2) * Math.PI) / 180)
  const points: LngLat[] = []
  for (let y = south; y < north; y += dy) for (let x = west; x < east; x += dx) {
    const px = x + (0.15 + random() * 0.7) * dx, py = y + (0.15 + random() * 0.7) * dy
    if (pointInRing(px, py, ring)) points.push([px, py])
  }
  return points
}
