import { expect, it } from 'vitest'
import { fromBaidu, fromGcj, toGcj } from '@/lib/coords'

it('武汉轨迹坐标来回转换误差小于 5 m', () => {
  for (const [x, y] of [[114.27, 30.59], [114.41, 30.50]]) {
    const [lng, lat] = fromGcj(...toGcj(x, y))
    expect(Math.hypot(lng - x, lat - y) * 111320).toBeLessThan(5)
  }
  const [x, y] = fromBaidu(114.270134, 30.594519)
  expect(x).toBeCloseTo(114.258, 2)
  expect(y).toBeCloseTo(30.591, 2)
})
