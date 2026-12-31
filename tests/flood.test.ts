import { expect, it } from 'vitest'
import { floodGrid, floodStats } from '@/lib/flood'
import { squareRing } from '@/lib/geo'

it('淹没面积和水量在最低点为零，随水位单调增长，计入边界格面积', () => {
  const cells = [2, 1, 0.5].map(area => ({ area, latitude: 0, longitude: 0 }))
  const at = (level: number) => floodStats(cells, [1, 2, 3], level)
  expect(at(1)).toEqual({ area: 0, volume: 0 })
  expect(at(2)).toEqual({ area: 2, volume: 2 })
  expect(at(4)).toEqual({ area: 3.5, volume: 8.5 })
})

it('拒绝退化及过大范围，正常圈选有界采样', () => {
  expect(() => floodGrid(squareRing(103, 31, 1))).toThrow('范围过大')
  expect(() => floodGrid(squareRing(103, 31, 0))).toThrow('有效面积')
  expect(floodGrid(squareRing(103, 31, 0.01)).length).toBeLessThan(6600)
})
