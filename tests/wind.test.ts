import { describe, expect, it } from 'vitest'
import { outside } from '../src/lib/wind'
import { advance, sampleWind, spawn, type WindGrid } from '@/lib/wind'
import { mulberry32 } from '@/lib/scatter'

/** 4 列 3 行：经度 0/90/180/270，纬度 90/0/-90。 */
const grid: WindGrid = { nx: 4, ny: 3, u: [0, 0, 0, 0, 10, 20, 30, 40, 0, 0, 0, 0], v: [1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3] }

describe('sampleWind', () => {
  it('格点上取原值，格点间线性过渡', () => {
    expect(sampleWind(grid, 90, 0)).toEqual([20, 2])
    expect(sampleWind(grid, 45, 0)[0]).toBeCloseTo(15)
    expect(sampleWind(grid, 0, 45)).toEqual([5, 1.5])
  })
  it('经度首尾相接，负经度等同加 360', () => {
    expect(sampleWind(grid, 315, 0)[0]).toBeCloseTo(25)
    expect(sampleWind(grid, -90, 0)).toEqual(sampleWind(grid, 270, 0))
  })
  it('两极不越界', () => {
    expect(sampleWind(grid, 10, 90)[1]).toBe(1)
    expect(sampleWind(grid, 10, -90)[1]).toBe(3)
  })
})

describe('advance', () => {
  it('赤道上东风分量每秒 111319.49 米等于 1 度', () => {
    const [lng, lat] = advance(10, 0, [111319.49, 0], 1)
    expect(lng).toBeCloseTo(11)
    expect(lat).toBe(0)
  })
  it('纬度 60° 处同样的距离跨过两倍经度', () => {
    expect(advance(0, 60, [111319.49, 0], 1)[0]).toBeCloseTo(2)
  })
  it('越过 180° 经线后回到西经', () => {
    expect(advance(179.5, 0, [111319.49, 0], 1)[0]).toBeCloseTo(-179.5)
  })
})

describe('spawn', () => {
  it('落在范围内，跨 180° 经线也正确', () => {
    const random = mulberry32(3)
    for (let i = 0; i < 200; i++) {
      const [lng, lat] = spawn({ west: 170, east: -170, south: -10, north: 20 }, random)
      expect(Math.abs(lng)).toBeGreaterThanOrEqual(170)
      expect(lat).toBeGreaterThanOrEqual(-10)
      expect(lat).toBeLessThanOrEqual(20)
    }
  })
})

describe('粒子是否离开画面', () => {
  const area = { west: 100, east: 140, south: 0, north: 40 }
  it('范围内和一成余量内都不算离开', () => {
    expect(outside(area, 120, 20)).toBe(false)
    expect(outside(area, 97, 20)).toBe(false)
    expect(outside(area, 90, 20)).toBe(true)
    expect(outside(area, 120, 50)).toBe(true)
  })
  it('跨越 180° 经线的范围', () => {
    const across = { west: 160, east: -160, south: -20, north: 20 }
    expect(outside(across, 179, 0)).toBe(false)
    expect(outside(across, -170, 0)).toBe(false)
    expect(outside(across, 0, 0)).toBe(true)
  })
  it('全球范围内没有粒子离开', () => {
    const globe = { west: -180, east: 180, south: -90, north: 90 }
    for (const lng of [-180, 0, 179.9]) expect(outside(globe, lng, 60)).toBe(false)
  })
})

describe('朝向镜头的半球', () => {
  const globe = { west: -180, east: 180, south: -90, north: 90 }
  it('跨日期变更线和俯视北极时只在正面撒点', () => {
    const random = mulberry32(42)
    for (let i = 0; i < 500; i++) {
      const [lng] = spawn(globe, random, { x: -1, y: 0, z: 0 })
      const [, lat] = spawn(globe, random, { x: 0, y: 0, z: 1 })
      expect(Math.abs(lng)).toBeGreaterThanOrEqual(90)
      expect(lat).toBeGreaterThanOrEqual(0)
    }
  })
  it('镜头转到地球背面后，全球范围内的旧粒子也要重生', () => {
    const camera = { x: 1, y: 0, z: 0 }
    expect(outside(globe, 179, 20, camera)).toBe(true)
    expect(outside(globe, 10, 20, camera)).toBe(false)
  })
  it('刚超出一成余量时重生', () => {
    const area = { west: 170, east: -170, south: -10, north: 10 }
    expect(outside(area, -168, 12)).toBe(false)
    expect(outside(area, -167.99, 12)).toBe(true)
    expect(outside(area, 168, -12.01)).toBe(true)
  })
})
