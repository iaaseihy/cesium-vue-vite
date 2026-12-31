import { Cartesian3, Cartographic, EllipsoidGeodesic, Matrix4, Transforms } from 'cesium'

export function spaceDistance(path: Cartesian3[]) {
  return path.reduce((sum, p, i) => i ? sum + Cartesian3.distance(path[i - 1], p) : sum, 0)
}

export function groundPath(points: Cartographic[], spacing = 20) {
  const samples = [Cartographic.clone(points[0])]
  for (let i = 1; i < points.length; i++) {
    const arc = new EllipsoidGeodesic(points[i - 1], points[i])
    const count = Math.max(1, Math.ceil(arc.surfaceDistance / spacing))
    if (samples.length + count > 5000) throw new Error('沿地表采样超过 5,000 点，请缩短路线后重新测量')
    for (let j = 1; j < count; j++) samples.push(arc.interpolateUsingFraction(j / count))
    samples.push(Cartographic.clone(points[i]))
  }
  return samples
}

export function heightDifference(a: Cartographic, b: Cartographic) {
  const horizontal = new EllipsoidGeodesic(a, b).surfaceDistance
  return { horizontal, vertical: Math.abs(a.height - b.height) }
}

export function projectedArea(points: Cartographic[]) {
  const flat = points.map(p => Cartesian3.fromRadians(p.longitude, p.latitude))
  const local = Matrix4.inverseTransformation(Transforms.eastNorthUpToFixedFrame(flat[0]), new Matrix4())
  const xy = flat.map(p => Matrix4.multiplyByPoint(local, p, new Cartesian3()))
  let twiceArea = 0
  xy.forEach(({ x, y }, i) => {
    const next = xy[(i + 1) % xy.length]
    twiceArea += x * next.y - next.x * y
  })
  return Math.abs(twiceArea) / 2
}
