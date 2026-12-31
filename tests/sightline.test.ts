import { Cartesian3, Cartographic } from 'cesium'
import { expect, it } from 'vitest'
import { sightline } from '@/lib/sightline'

const profile = [0, 20, 0, 40, 0].map((h, i) => Cartographic.fromDegrees(i * 0.001, 0, h))
it('报告首个遮挡，而非最高的山峰，抬升后可通视', () => {
  const blocked = sightline(profile, 10, 10)
  expect(blocked.clearance).toBeCloseTo(-30, 1)
  expect(Cartesian3.distance(blocked.start, blocked.hit!) / blocked.length).toBeCloseTo(0.125, 3)
  expect(sightline(profile, 50, 50).hit).toBeUndefined()
})
it('计入地球曲率，并拒绝无效地形剖面', () => {
  const flat = [0, 0.5, 1].map(x => Cartographic.fromDegrees(x, 0))
  expect(sightline(flat, 1, 1).clearance).toBeLessThan(-200)
  expect(() => sightline([], 1, 2)).toThrow('剖面')
})
