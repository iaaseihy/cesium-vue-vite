import { expect, it } from 'vitest'
import { heatField, heatGrid, type HeatPoint } from '@/lib/heatField'

const grid = heatGrid([[118, 37, 1]], 100, 500)
const point: HeatPoint = [118 + grid.dx / 2, 37 + grid.dy / 2, 0.1]
const center = 5 * grid.width + 5

it('单点在中心最高，按米等距衰减，半径外无贡献', () => {
  const values = heatField(grid, [point], 250, 1)
  expect(values[center]).toBe(Math.max(...values))
  expect(values[center]).toBeGreaterThan(values[center + 1])
  expect(values[center + 1]).toBeCloseTo(values[center + grid.width])
  expect(values[center + 3]).toBe(0)
  expect(values.every(v => v >= 0 && v <= 1)).toBe(true)
})

it('权重相加，强度不被归一化抵消', () => {
  const value = (points: HeatPoint[], gain = 1) => heatField(grid, points, 300, gain)[center]
  expect(value([point, point])).toBeCloseTo(value([point], 2))
  expect(value([point, point])).toBeGreaterThan(value([point]))
  expect(value([])).toBe(0)
  expect(value([point], 0)).toBe(0)
})
