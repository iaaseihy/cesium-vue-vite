type Point = [number, number]

/** 仅用于本项目武汉公交轨迹的近似纠偏。 */
export function toGcj(lng: number, lat: number): Point {
  const x = lng - 105, y = lat - 35, pi = Math.PI
  const wave = (a: number, b: number, c: number, d: number) => (a * Math.sin(b * pi) + c * Math.sin(d * pi)) * 2 / 3
  const common = wave(20, 6 * x, 20, 2 * x)
  const dy = -100 + 2 * x + 3 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * Math.sqrt(Math.abs(x))
    + common + wave(20, y, 40, y / 3) + wave(160, y / 12, 320, y / 30)
  const dx = 300 + x + 2 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * Math.sqrt(Math.abs(x))
    + common + wave(20, x, 40, x / 3) + wave(150, x / 12, 300, x / 30)
  const a = 6378245, e2 = 0.006693421622965943, rad = lat * pi / 180
  const m = 1 - e2 * Math.sin(rad) ** 2
  return [lng + dx * 180 * Math.sqrt(m) / (a * Math.cos(rad) * pi), lat + dy * 180 * m ** 1.5 / (a * (1 - e2) * pi)]
}

export function fromGcj(lng: number, lat: number): Point {
  let x = lng, y = lat
  for (let i = 0; i < 3; i++) {
    const [gx, gy] = toGcj(x, y)
    x += lng - gx
    y += lat - gy
  }
  return [x, y]
}

export function fromBaidu(lng: number, lat: number) {
  const x = lng - 0.0065, y = lat - 0.006, k = Math.PI * 3000 / 180
  const r = Math.hypot(x, y) - 0.00002 * Math.sin(y * k)
  const theta = Math.atan2(y, x) - 0.000003 * Math.cos(x * k)
  return fromGcj(r * Math.cos(theta), r * Math.sin(theta))
}
