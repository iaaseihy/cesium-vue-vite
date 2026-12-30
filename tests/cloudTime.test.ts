import { describe, expect, it } from 'vitest'
import { cloudTime } from '@/lib/cloudTime'

describe('云层演化时间', () => {
  it('按秒累计，切换风速不会改变已经走过的距离', () => {
    const time = cloudTime(1000, 1)
    expect(time(11000)).toBe(10)
    expect(time(11000, 2)).toBe(10)
    expect(time(12500)).toBe(13)
  })

  it('无风时暂停，恢复后不补算暂停时长', () => {
    const time = cloudTime(0, 0.5)
    expect(time(1000, 0)).toBe(0.5)
    expect(time(50000)).toBe(0.5)
    expect(time(60000, 1)).toBe(0.5)
    expect(time(61000)).toBe(1.5)
  })
})
