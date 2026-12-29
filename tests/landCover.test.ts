import { describe, expect, it } from 'vitest'
import { SPECIES, pickSpecies, speciesWeights, vegetationScore, type Rgb } from '@/lib/landCover'

const total = (weights: Record<string, number>) => Object.values(weights).reduce((sum, value) => sum + value, 0)
const conifers = ({ spruce, pine }: Record<string, number>) => spruce + pine

describe('vegetationScore', () => {
  it('林地得分高，水面、道路和屋顶得分低', () => {
    const forest: Rgb[] = [[58, 74, 50], [40, 52, 38], [88, 104, 66], [28, 33, 30]]
    const other: Rgb[] = [[70, 100, 120], [150, 148, 142], [205, 200, 190], [30, 45, 70], [120, 122, 121]]
    for (const color of forest) expect(vegetationScore(color), color.join()).toBeGreaterThan(0.6)
    for (const color of other) expect(vegetationScore(color), color.join()).toBeLessThan(0.15)
  })
})

describe('speciesWeights', () => {
  const site = { altitude: 1200, slope: 15, clump: 0.5 }

  it('比例之和为 1，混交时三类都有', () => {
    const weights = speciesWeights(site, 'mixed', 4000)
    expect(total(weights)).toBeCloseTo(1)
    for (const name of SPECIES) expect(weights[name], name).toBeGreaterThan(0)
  })

  it('越高针叶越多，接近林线以灌木为主', () => {
    expect(conifers(speciesWeights({ ...site, altitude: 2600 }, 'mixed', 4000))).toBeGreaterThan(conifers(speciesWeights(site, 'mixed', 4000)))
    expect(speciesWeights({ ...site, altitude: 3990 }, 'mixed', 4000).bush).toBeGreaterThan(0.7)
  })

  it('选定针叶或阔叶后不出现另一类', () => {
    expect(conifers(speciesWeights(site, 'broadleaf', 4000))).toBe(0)
    const { oak, ash, birch } = speciesWeights(site, 'conifer', 4000)
    expect(oak + ash + birch).toBe(0)
  })
})

describe('pickSpecies', () => {
  it('随机数取两端时编号都有效，同样输入结果相同', () => {
    const site = { altitude: 1200, slope: 15, clump: 0.5 }
    expect(pickSpecies(site, 'mixed', 4000, 0)).toBe(0)
    expect(pickSpecies(site, 'mixed', 4000, 0.9999999)).toBe(SPECIES.length - 1)
    expect(pickSpecies(site, 'mixed', 4000, 0.4)).toBe(pickSpecies(site, 'mixed', 4000, 0.4))
  })
})
