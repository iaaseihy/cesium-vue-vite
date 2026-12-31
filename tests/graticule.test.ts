import { expect, it } from 'vitest'
import { angleLabel, gridStep } from '@/lib/graticule'

it('全景和局部网格均有界并随比例变化', () => {
  expect(gridStep(360, 12)).toBe(30)
  expect(gridStep(4.1, 10)).toBe(0.5)
  expect(gridStep(0.001, 9)).toBe(0.001)
})
it('日期变更线、零度及南纬', () => {
  expect(angleLabel(181, false)).toBe('179°W')
  expect(angleLabel(180, false)).toBe('180°')
  expect(angleLabel(-0.00001, true)).toBe('0°')
  expect(angleLabel(-0.01, true)).toBe('0.01°S')
})
