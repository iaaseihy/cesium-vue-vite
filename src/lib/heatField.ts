import { METERS_PER_DEGREE, ringBounds, type LngLat } from './geo'

export type HeatPoint = [longitude: number, latitude: number, weight: number]

export function heatGrid(points: HeatPoint[], spacing: number, padding: number) {
  const { west, south, east, north } = ringBounds(points.map(([x, y]) => [x, y]))
  const dy = spacing / METERS_PER_DEGREE
  const dx = dy / Math.cos((south + north) * Math.PI / 360)
  const margin = Math.ceil(padding / spacing)
  const width = Math.ceil((east - west) / dx) + 2 * margin
  const height = Math.ceil((north - south) / dy) + 2 * margin
  const x0 = west - margin * dx, y0 = south - margin * dy
  const corners = Array.from({ length: (width + 1) * (height + 1) }, (_, i): LngLat =>
    [x0 + i % (width + 1) * dx, y0 + Math.floor(i / (width + 1)) * dy])
  return { width, height, corners, dx, dy, x0, y0, spacing }
}

export function heatField(grid: ReturnType<typeof heatGrid>, points: HeatPoint[], radius: number, gain: number) {
  const { width, height, dx, dy, x0, y0, spacing } = grid
  const values = new Float32Array(width * height)
  const r = radius / spacing
  for (const [lng, lat, weight] of points) {
    if (!(weight > 0)) continue
    const cx = (lng - x0) / dx - 0.5, cy = (lat - y0) / dy - 0.5
    for (let y = Math.max(0, Math.ceil(cy - r)); y <= Math.min(height - 1, cy + r); y++) {
      for (let x = Math.max(0, Math.ceil(cx - r)); x <= Math.min(width - 1, cx + r); x++) {
        const q = ((x - cx) ** 2 + (y - cy) ** 2) / (r * r)
        if (q < 1) values[y * width + x] += weight * (1 - q) ** 3
      }
    }
  }
  // 固定曝光曲线，不按当前最大值拉伸，否则调整强度会被归一化抵消。
  return values.map((value) => 1 - Math.exp(-gain * value * 1200 / radius))
}
