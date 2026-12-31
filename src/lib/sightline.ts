import { Cartesian3, Cartographic } from 'cesium'

/** 输入为沿测地线等距采样的椭球高。视线走地心直角坐标中的弦，不在经纬度中插值高程。 */
export function sightline(points: Cartographic[], eye: number, target: number) {
  if (points.length < 2 || points.some(p => !Number.isFinite(p.height))) throw new Error('地形剖面不完整，请重选两点')
  const raise = (p: Cartographic, h: number) => Cartesian3.fromRadians(p.longitude, p.latitude, p.height + h)
  const start = raise(points[0], eye), end = raise(points[points.length - 1], target)
  const length = Cartesian3.distance(start, end)
  let clearance = Infinity, crossing: number | undefined, previous = eye
  const current = new Cartesian3()
  for (let i = 1; i < points.length - 1; i++) {
    Cartesian3.lerp(start, end, i / (points.length - 1), current)
    const delta = Cartographic.fromCartesian(current).height - points[i].height
    clearance = Math.min(clearance, delta)
    if (crossing === undefined && delta < 0) crossing = (i - 1 + previous / (previous - delta)) / (points.length - 1)
    previous = delta
  }
  const hit = crossing === undefined ? undefined : Cartesian3.lerp(start, end, crossing, new Cartesian3())
  return { start, end, length, hit, clearance: Number.isFinite(clearance) ? clearance : Math.min(eye, target) }
}
