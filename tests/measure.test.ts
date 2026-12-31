import { Cartesian3, Cartographic } from 'cesium'
import { expect, it } from 'vitest'
import { groundPath, heightDifference, projectedArea, spaceDistance } from '@/lib/measure'

const a = Cartographic.fromDegrees(0, 0, 100)
const b = Cartographic.fromDegrees(1, 0, 50)

it('赤道一度约 111.32 km，水平距离与高差分别计算', () => {
  const { horizontal, vertical } = heightDifference(a, b)
  expect(horizontal / 1000).toBeCloseTo(111.32, 2)
  expect(vertical).toBe(50)
  expect(heightDifference(b, a).vertical).toBe(50)
})

it('按测地线加密折线，不重复连接点并限制采样量', () => {
  const samples = groundPath([a, b, a], 60000)
  expect(samples).toHaveLength(5)
  expect(samples[1].longitude).toBeCloseTo(b.longitude / 2)
  expect(spaceDistance([Cartesian3.ZERO, new Cartesian3(0, 3, 4), Cartesian3.ZERO])).toBe(10)
  expect(() => groundPath([a, b])).toThrow('缩短路线')
})

it('水平面积不受方向、顶点高度影响', () => {
  const ring = [a, Cartographic.fromDegrees(0.001, 0, 500), Cartographic.fromDegrees(0, 0.001)]
  expect(projectedArea(ring)).toBeCloseTo(111.31949 * 110.57428 / 2, 1)
  ring[1].height = 0
  expect(projectedArea(ring.reverse())).toBeCloseTo(6154.54, 1)
})
