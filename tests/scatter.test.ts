import { describe, expect, it } from 'vitest'
import { METERS_PER_DEGREE, pointInRing, squareRing } from '@/lib/geo'
import { scatter } from '@/lib/scatter'

describe('scatter', () => {
  const ring = squareRing(0, 0, 100 / METERS_PER_DEGREE)
  it('同一 seed 结果一致，不同 seed 结果不同', () => {
    expect(scatter(ring, 10, 7)).toEqual(scatter(ring, 10, 7))
    expect(scatter(ring, 10, 7)).not.toEqual(scatter(ring, 10, 8))
  })
  it('所有点都在范围内', () => {
    expect(scatter(ring, 10, 1).every(([x, y]) => pointInRing(x, y, ring))).toBe(true)
  })
  it('最小间距不低于 spacing 的 30%', () => {
    const points = scatter(ring, 10, 3).map(([x, y]) => [x * METERS_PER_DEGREE, y * METERS_PER_DEGREE])
    let nearest = Infinity
    points.forEach((a, i) => points.slice(i + 1).forEach((b) => { nearest = Math.min(nearest, Math.hypot(a[0] - b[0], a[1] - b[1])) }))
    expect(nearest).toBeGreaterThanOrEqual(3 - 1e-6)
  })
})
