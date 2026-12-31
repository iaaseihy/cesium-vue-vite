import { expect, it } from 'vitest'
import { damLevel } from '@/lib/damLevel'

it('关闸不放水，部分开度与时间成正比，上下游不倒灌', () => {
  expect(damLevel(300, 180, 0, 90)).toEqual({ up: 300, down: 180 })
  expect(damLevel(300, 180, 0.5, 10)).toEqual({ up: 297, down: 183 })
  expect(damLevel(300, 180, 1, 1000)).toEqual({ up: 240, down: 240 })
  expect(damLevel(180, 200, 1, 10)).toEqual({ up: 180, down: 200 })
})
