/** 全球等距格网风场，单位米/秒。行从北到南，列从 0° 经线向东。 */
export interface WindGrid { nx: number; ny: number; u: ArrayLike<number>; v: ArrayLike<number> }

/** 经纬度范围，单位为度。west 大于 east 表示跨越 180° 经线。 */
export interface WindArea { west: number; east: number; south: number; north: number }

const METERS_PER_DEGREE = 111319.49
/** 再靠近极点，经度变化过快，粒子会打转。 */
export const MAX_LATITUDE = 84

/** 双线性取风速，经度方向首尾相接。 */
export function sampleWind({ nx, ny, u, v }: WindGrid, lng: number, lat: number): [number, number] {
  const x = ((((lng % 360) + 360) % 360) / 360) * nx
  const y = Math.min(Math.max(((90 - lat) / 180) * (ny - 1), 0), ny - 1)
  const x0 = Math.floor(x) % nx, x1 = (x0 + 1) % nx
  const y0 = Math.floor(y), y1 = Math.min(y0 + 1, ny - 1)
  const s = x - Math.floor(x), t = y - y0
  const mix = (field: ArrayLike<number>) =>
    (field[y0 * nx + x0] * (1 - s) + field[y0 * nx + x1] * s) * (1 - t) + (field[y1 * nx + x0] * (1 - s) + field[y1 * nx + x1] * s) * t
  return [mix(u), mix(v)]
}

/** 顺风走 seconds 秒后的经纬度。 */
export function advance(lng: number, lat: number, [u, v]: readonly [number, number], seconds: number): [number, number] {
  const nextLat = lat + (v * seconds) / METERS_PER_DEGREE
  const nextLng = lng + (u * seconds) / (METERS_PER_DEGREE * Math.cos((lat * Math.PI) / 180))
  return [((((nextLng + 180) % 360) + 360) % 360) - 180, nextLat]
}

/** 是否已离开范围，四周留一成余量。 */
export function outside({ west, east, south, north }: WindArea, lng: number, lat: number): boolean {
  const width = east >= west ? east - west : east - west + 360
  const height = north - south
  if (lat < south - height * 0.1 || lat > north + height * 0.1) return true
  const across = (((lng - west + width * 0.1) % 360) + 360) % 360
  return across > width * 1.2
}

/** 在范围内按面积均匀取一点，高纬度不会过密。 */
export function spawn(area: WindArea, random: () => number): [number, number] {
  const width = area.east >= area.west ? area.east - area.west : area.east - area.west + 360
  const lng = area.west + random() * width
  const sine = (lat: number) => Math.sin((Math.min(Math.max(lat, -MAX_LATITUDE), MAX_LATITUDE) * Math.PI) / 180)
  const low = sine(area.south), high = sine(area.north)
  return [lng > 180 ? lng - 360 : lng, (Math.asin(low + random() * (high - low)) * 180) / Math.PI]
}
