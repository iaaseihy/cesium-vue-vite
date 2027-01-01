export function gridStep(span: number, density: number) {
  return [0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 30, 45, 60]
    .find(step => step * density >= span) ?? 60
}

export function angleLabel(degrees: number, latitude: boolean) {
  const v = Math.round(((degrees + 540) % 360 - 180) * 1000) / 1000
  const suffix = latitude ? (v < 0 ? 'S' : 'N') : (v < 0 ? 'W' : 'E')
  return `${Math.abs(v)}°${v === 0 || Math.abs(v) === 180 ? '' : suffix}`
}

const DEGREES = 180 / Math.PI
const EARTH_RADIUS = 6371000

/** 镜头到地平线的地心角，单位度。 */
export function horizonAngle(height: number) {
  return Math.acos(EARTH_RADIUS / (EARTH_RADIUS + Math.max(height, 1))) * DEGREES
}

/** 垂直俯视时画面横跨的地心角，单位度。fov 为弧度。 */
export function viewSpan(height: number, fov: number) {
  const k = (EARTH_RADIUS + Math.max(height, 1)) / EARTH_RADIUS * Math.sin(fov / 2)
  return k < 1 ? 2 * (Math.asin(k) - fov / 2) * DEGREES : 2 * horizonAngle(height)
}

/** 两点的地心角，单位度。 */
export function arcBetween(lng1: number, lat1: number, lng2: number, lat2: number) {
  const a = lat1 / DEGREES, b = lat2 / DEGREES
  const cos = Math.sin(a) * Math.sin(b) + Math.cos(a) * Math.cos(b) * Math.cos((lng2 - lng1) / DEGREES)
  return Math.acos(Math.min(1, Math.max(-1, cos))) * DEGREES
}
