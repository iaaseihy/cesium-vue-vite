export const MAX_DBZ = 70
export const TOP_KM = 16

interface RadarTile {
  width: number
  height: number
  depth: number
  dbz: Float32Array
}

/** 单块 [高度, 纬度, 经度]，经度变化最快。零表示无可见回波。 */
export function encodeRadarTile({ width, height, depth, dbz }: RadarTile) {
  if (dbz.length !== width * height * depth) throw new Error('雷达数据长度与体素尺寸不符，请检查网格维度')
  const data = Uint8Array.from(dbz, value => Number.isFinite(value) && value > 0
    ? Math.max(1, Math.round(Math.min(value / MAX_DBZ, 1) * 255)) : 0)
  return { width, height, depth, data }
}

export function demoRadarTile(): RadarTile {
  const width = 128, height = 96, depth = 64
  const dbz = new Float32Array(width * height * depth).fill(-1)
  // 局部坐标单位为 km；强对流核随高度向东偏移，上部展宽成砧状。
  const storms = [
    { x: -19, y: 6, peak: 52, radius: 7, top: 10 }, { x: -5, y: 1, peak: 67, radius: 8, top: 15 },
    { x: 12, y: -6, peak: 59, radius: 6, top: 12 }, { x: 21, y: 7, peak: 43, radius: 5, top: 8 },
  ]
  for (let z = 0; z < depth; z++) {
    const h = (z + 0.5) * TOP_KM / depth
    for (const storm of storms) {
      if (h >= storm.top) continue
      const t = h / storm.top
      const radius = storm.radius * (0.85 + 0.5 * t * t)
      const core = storm.peak * (1 - 1.15 * (t - 0.24) ** 2) * Math.min(1, 6 * (1 - t))
      for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
        const dx = (x + 0.5 - width / 2) * 0.6 - storm.x - 9 * t * t
        const dy = (y + 0.5 - height / 2) * 0.6 - storm.y - 1.2 * Math.sin(dx / 3 + t)
        const r2 = (dx * dx + dy * dy * 1.35) / (radius * radius)
        if (r2 > 6) continue
        const ripple = 2.5 * Math.sin(dx + h) * Math.cos(dy / 2) + 2 * Math.sin(dx / 2 - dy + h)
        const value = core * Math.exp(-0.5 * r2) + ripple
        const i = (z * height + y) * width + x
        if (value > 4) dbz[i] = Math.max(dbz[i], value)
      }
    }
  }
  return { width, height, depth, dbz }
}
