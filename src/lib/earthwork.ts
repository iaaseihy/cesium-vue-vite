import { METERS_PER_DEGREE, pointInRing, ringBounds, type LngLat } from './geo'

export interface GridCell { longitude: number; latitude: number; area: number }
export interface EarthworkResult {
  cut: number; fill: number; net: number; area: number
  minHeight: number; maxHeight: number; averageHeight: number; samples: number
}

/** 规则格网，边界格按 4x4 子采样计算覆盖率，因此总面积随格网加密收敛到多边形面积。 */
export function buildGrid(ring: readonly LngLat[], spacing: number): GridCell[] {
  const { west, east, south, north } = ringBounds(ring)
  const metersPerLng = METERS_PER_DEGREE * Math.cos((((south + north) / 2) * Math.PI) / 180)
  const columns = Math.max(1, Math.ceil(((east - west) * metersPerLng) / spacing))
  const rows = Math.max(1, Math.ceil(((north - south) * METERS_PER_DEGREE) / spacing))
  const dx = (east - west) / columns, dy = (north - south) / rows
  const cellArea = dx * metersPerLng * dy * METERS_PER_DEGREE
  const cells: GridCell[] = []
  for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
    let hits = 0, sumX = 0, sumY = 0
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const x = west + (column + (i + 0.5) / 4) * dx, y = south + (row + (j + 0.5) / 4) * dy
      if (pointInRing(x, y, ring)) { hits++; sumX += x; sumY += y }
    }
    if (hits) cells.push({ longitude: sumX / hits, latitude: sumY / hits, area: (cellArea * hits) / 16 })
  }
  return cells
}

export function computeEarthwork(cells: readonly GridCell[], heights: readonly number[], designHeight: number): EarthworkResult {
  if (cells.length !== heights.length || cells.length === 0) throw new Error('cells 与 heights 必须等长且非空')
  let cut = 0, fill = 0, area = 0, weighted = 0, minHeight = Infinity, maxHeight = -Infinity
  cells.forEach((cell, i) => {
    const delta = heights[i] - designHeight
    if (delta > 0) cut += delta * cell.area
    else fill -= delta * cell.area
    area += cell.area
    weighted += heights[i] * cell.area
    minHeight = Math.min(minHeight, heights[i])
    maxHeight = Math.max(maxHeight, heights[i])
  })
  return { cut, fill, net: cut - fill, area, minHeight, maxHeight, averageHeight: weighted / area, samples: cells.length }
}
