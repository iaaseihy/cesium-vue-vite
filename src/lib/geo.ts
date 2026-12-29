import { Cartographic, Math as CesiumMath, type Cartesian3 } from 'cesium'

/** [经度, 纬度]，单位为度。 */
export type LngLat = [number, number]

export const METERS_PER_DEGREE = 111319.49079327358

export function pointInRing(x: number, y: number, ring: readonly LngLat[]): boolean {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

export function ringBounds(ring: readonly LngLat[]) {
  const lngs = ring.map((p) => p[0]), lats = ring.map((p) => p[1])
  return { west: Math.min(...lngs), east: Math.max(...lngs), south: Math.min(...lats), north: Math.max(...lats) }
}

/** 点到多边形边界的最短距离（米）。 */
export function distanceToRing(lng: number, lat: number, ring: readonly LngLat[]): number {
  const scaleX = METERS_PER_DEGREE * Math.cos((lat * Math.PI) / 180)
  const local = ring.map(([x, y]) => [(x - lng) * scaleX, (y - lat) * METERS_PER_DEGREE])
  return Math.min(...local.map(([ax, ay], i) => {
    const [bx, by] = local[(i + 1) % local.length]
    const dx = bx - ax, dy = by - ay
    const t = Math.min(1, Math.max(0, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)))
    return Math.hypot(ax + t * dx, ay + t * dy)
  }))
}

export function toRing(positions: readonly Cartesian3[]): LngLat[] {
  return positions.map((position) => {
    const { longitude, latitude } = Cartographic.fromCartesian(position)
    return [CesiumMath.toDegrees(longitude), CesiumMath.toDegrees(latitude)]
  })
}

/** 以中心点和半边长（度）构造矩形环，用作功能的默认范围。 */
export function squareRing(lng: number, lat: number, half: number): LngLat[] {
  return [[lng - half, lat - half], [lng + half, lat - half], [lng + half, lat + half], [lng - half, lat + half]]
}

/** 每条边细分为 perEdge 段并首尾闭合，用于让墙体、边线贴合起伏地形。 */
export function densifyRing(ring: readonly LngLat[], perEdge: number): LngLat[] {
  const points = ring.flatMap(([x, y], i) => {
    const [nextX, nextY] = ring[(i + 1) % ring.length]
    return Array.from({ length: perEdge }, (_, k): LngLat => [x + ((nextX - x) * k) / perEdge, y + ((nextY - y) * k) / perEdge])
  })
  return [...points, ring[0]]
}
