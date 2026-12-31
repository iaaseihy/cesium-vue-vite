export interface Pose { east: number; north: number; heading: number; pitch: number }

export function advance(p: Pose, forward: number, right: number, distance: number, limit: number) {
  const step = distance / Math.max(1, Math.hypot(forward, right))
  const cos = Math.cos(p.heading), sin = Math.sin(p.heading)
  const clamp = (v: number) => Math.max(-limit, Math.min(limit, v))
  const east = clamp(p.east + step * (forward * sin + right * cos))
  const north = clamp(p.north + step * (forward * cos - right * sin))
  return { east, north, distance: Math.hypot(east - p.east, north - p.north) }
}

export function groundAt(values: number[], size: number, x: number, y: number) {
  const i = Math.min(size - 2, Math.floor(x)), j = Math.min(size - 2, Math.floor(y))
  const row = (k: number) => values[k] * (1 - x + i) + values[k + 1] * (x - i)
  return row(j * size + i) * (1 - y + j) + row((j + 1) * size + i) * (y - j)
}
