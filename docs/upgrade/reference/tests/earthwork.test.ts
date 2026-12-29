import { describe, expect, it } from 'vitest'
import { buildGrid, computeEarthwork } from '@/lib/earthwork'
import type { LngLat } from '@/lib/geo'

const M = 111319.49079327358
const square = (meters: number): LngLat[] => { const d = meters / M; return [[0, 0], [d, 0], [d, d], [0, d]] }

describe('earthwork', () => {
  it('平地高出设计面 5m：挖方 = 面积 x 5', () => {
    const cells = buildGrid(square(100), 5)
    const r = computeEarthwork(cells, cells.map(() => 15), 10)
    expect(r.area).toBeCloseTo(10000, -1)
    expect(r.cut / 50000).toBeCloseTo(1, 3)
    expect(r.fill).toBe(0)
  })
  it('以平均高程为设计面时挖填平衡', () => {
    const cells = buildGrid(square(100), 5)
    const heights = cells.map((c) => c.longitude * M * 0.2)
    const avg = computeEarthwork(cells, heights, 0).averageHeight
    expect(Math.abs(computeEarthwork(cells, heights, avg).net)).toBeLessThan(1e-3)
  })
  it('三角形面积误差小于 1%', () => {
    const d = 100 / M
    const area = buildGrid([[0, 0], [d, 0], [0, d]], 2).reduce((s, c) => s + c.area, 0)
    expect(Math.abs(area - 5000) / 5000).toBeLessThan(0.01)
  })
})
