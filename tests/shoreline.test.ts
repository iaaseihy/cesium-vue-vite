import { describe, expect, it } from 'vitest'
import { smoothShoreline } from '../src/lib/shoreline'

const SIZE = 64
const make = (water: (x: number, y: number) => boolean) =>
  Uint8Array.from({ length: SIZE * SIZE }, (_, i) => (water(i % SIZE, Math.floor(i / SIZE)) ? 255 : 0))

describe('岸线平滑', () => {
  it('台阶状斜岸变成接近直线的等值线', () => {
    const mask = make((x, y) => x > Math.floor(y / 4) * 4)
    smoothShoreline(mask)
    const crossing = (y: number) => {
      for (let x = 1; x < SIZE; x++) {
        const a = mask[y * SIZE + x - 1], b = mask[y * SIZE + x]
        if (a < 128 && b >= 128) return x - 1 + (128 - a) / (b - a)
      }
      return NaN
    }
    const offsets = Array.from({ length: 24 }, (_, i) => crossing(20 + i) - (20 + i))
    expect(Math.max(...offsets) - Math.min(...offsets)).toBeLessThan(1)
  })
  it('横竖方向一致，远离岸线处不变', () => {
    const vertical = make((x) => x >= 32), horizontal = make((_, y) => y >= 32)
    smoothShoreline(vertical)
    smoothShoreline(horizontal)
    for (let i = 0; i < SIZE; i++) expect(vertical[10 * SIZE + i]).toBe(horizontal[i * SIZE + 10])
    expect(vertical[10 * SIZE]).toBe(0)
    expect(vertical[10 * SIZE + 63]).toBe(255)
  })
  it('只有一个值的瓦片原样返回', () => {
    const mask = Uint8Array.of(255)
    smoothShoreline(mask)
    expect([...mask]).toEqual([255])
  })
})
