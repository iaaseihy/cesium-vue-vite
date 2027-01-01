import { expect, it } from 'vitest'
import { arcBetween, gridStep, horizonAngle, viewSpan } from '@/lib/graticule'

const fov = Math.PI / 3

it('默认视高的跨度约 73°，间隔 10°', () => {
  const span = viewSpan(5_300_000, fov)
  expect(span).toBeCloseTo(72.68, 1)
  expect(gridStep(span, 11)).toBe(10)
})
it('整个地球入画时，跨度等于两侧地平线之间的角度', () => {
  expect(viewSpan(12_000_000, fov)).toBeCloseTo(2 * horizonAngle(12_000_000))
})
it('跨日期变更线的地心角取短边', () => {
  expect(arcBetween(170, 0, -170, 0)).toBeCloseTo(20)
})
