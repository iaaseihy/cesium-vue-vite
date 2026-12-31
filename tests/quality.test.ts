import { describe, expect, it } from 'vitest'
import { pixelRatio, presets, qualityOf } from '../src/lib/quality'

describe('全局画质', () => {
  it('标准档保留 1080p 原生像素，高档最多使用两倍像素比', () => {
    expect(pixelRatio('medium', 1)).toBe(1)
    expect(pixelRatio('medium', 2)).toBe(1)
    expect(pixelRatio('high', 3)).toBe(2)
    expect(pixelRatio('high', 1)).toBe(1)
    expect(pixelRatio('low', 1)).toBe(0.75)
  })
  it('未知档位回退到标准，三档逐级增加负载', () => {
    expect(qualityOf('unknown')).toBe('medium')
    const { low, medium, high } = presets
    for (const key of ['waves', 'steps', 'scale', 'near', 'middle', 'trails', 'volume'] as const) {
      expect(low[key]).toBeLessThan(medium[key])
      expect(medium[key]).toBeLessThan(high[key])
    }
  })
})
