import { expect, it } from 'vitest'
import { advance, groundAt } from '@/lib/walk'

it('朝北前进、朝东侧移、对角速度和边界', () => {
  const p = { east: 0, north: 0, heading: 0, pitch: 0 }
  expect(advance(p, 1, 0, 3, 10).north).toBe(3)
  expect(advance({ ...p, heading: Math.PI / 2 }, 0, 1, 3, 10).north).toBeCloseTo(-3)
  expect(advance(p, 1, 1, 5, 10).distance).toBeCloseTo(5)
  expect(advance({ ...p, east: 10 }, 0, 1, 5, 10).distance).toBe(0)
})

it('格网中心和最大边界的高程', () => {
  expect(groundAt([2, 4, 6, 8], 2, 0.5, 0.5)).toBe(5)
  expect(groundAt([2, 4, 6, 8], 2, 1, 1)).toBe(8)
})
