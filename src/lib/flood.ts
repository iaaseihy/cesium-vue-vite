import { buildGrid, computeEarthwork, type GridCell } from './earthwork'
import { METERS_PER_DEGREE, ringBounds, type LngLat } from './geo'

export function floodGrid(ring: LngLat[]) {
  const { west, east, south, north } = ringBounds(ring)
  const size = Math.max(east - west, north - south) * METERS_PER_DEGREE
  if (size > 10000) throw new Error('范围过大，请将宽度和高度缩小到 10 公里以内')
  const cells = buildGrid(ring, Math.max(2, size / 80))
  if (!cells.length || cells[0].area === 0) throw new Error('范围没有有效面积，请重新圈选')
  return cells
}

export function floodStats(cells: GridCell[], heights: number[], level: number) {
  const { fill } = computeEarthwork(cells, heights, level)
  const area = cells.reduce((sum, cell, i) => heights[i] < level ? sum + cell.area : sum, 0)
  return { volume: fill, area }
}
