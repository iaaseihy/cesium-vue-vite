import { expect, it } from 'vitest'
import { demoRadarTile, encodeRadarTile } from '@/lib/radar'

it('按输入顺序保留反射率，过滤缺测值并限制量化范围', () => {
  const dbz = new Float32Array([-1, NaN, 0, 0.1, 14, 35, 70, 90])
  const tile = { dbz, width: 2, height: 2, depth: 2 }
  expect([...encodeRadarTile(tile).data]).toEqual([0, 0, 0, 1, 51, 128, 255, 255])
  expect(() => encodeRadarTile({ ...tile, depth: 3 })).toThrow('维度')
})

it('合成对流场含强回波，垂直末层为无回波', () => {
  const { data, width, height, depth } = encodeRadarTile(demoRadarTile())
  expect(data.length).toBe(width * height * depth)
  expect(data.some(v => v > 230)).toBe(true)
  expect(data.subarray(-width * height).every(v => !v)).toBe(true)
})
