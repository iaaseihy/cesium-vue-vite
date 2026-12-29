function hash(x: number, y: number, z: number, seed: number): number {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647) ^ Math.imul(seed, 1274126177)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295
}

const wrap = (value: number, period: number) => ((value % period) + period) % period
const fade = (t: number) => t * t * (3 - 2 * t)
const mix = (a: number, b: number, t: number) => a + (b - a) * t

/** 可平铺 value noise：格点坐标按 period 取模，保证纹理 REPEAT 时无接缝。 */
function valueNoise(x: number, y: number, z: number, period: number): number {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z)
  const u = fade(x - xi), v = fade(y - yi), w = fade(z - zi)
  const at = (dx: number, dy: number, dz: number) =>
    hash(wrap(xi + dx, period), wrap(yi + dy, period), wrap(zi + dz, period), 1)
  return mix(
    mix(mix(at(0, 0, 0), at(1, 0, 0), u), mix(at(0, 1, 0), at(1, 1, 0), u), v),
    mix(mix(at(0, 0, 1), at(1, 0, 1), u), mix(at(0, 1, 1), at(1, 1, 1), u), v), w)
}

/** 可平铺 Worley noise，返回 1 - 最近特征点距离。 */
function worley(x: number, y: number, z: number, period: number): number {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z)
  let nearest = 1
  for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = wrap(xi + i, period), cy = wrap(yi + j, period), cz = wrap(zi + k, period)
    const dx = xi + i + hash(cx, cy, cz, 2) - x
    const dy = yi + j + hash(cx, cy, cz, 3) - y
    const dz = zi + k + hash(cx, cy, cz, 4) - z
    nearest = Math.min(nearest, dx * dx + dy * dy + dz * dz)
  }
  return 1 - Math.sqrt(nearest)
}

/** 按均值/标准差拉伸到 0..1，使着色器里的覆盖率阈值与噪声的原始分布无关。 */
function normalize(values: Float32Array): Float32Array {
  const mean = values.reduce((sum, v) => sum + v, 0) / values.length
  const deviation = Math.sqrt(values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length)
  return values.map((v) => Math.min(1, Math.max(0, 0.5 + ((v - mean) / deviation) * 0.2)))
}

/** RG8 三维噪声：R = Perlin-Worley 主体形状，G = Worley 细节侵蚀。 */
export function createCloudNoise(size: number): Uint8Array {
  const count = size * size * size
  const shape = new Float32Array(count)
  const detail = new Float32Array(count)
  let index = 0
  for (let z = 0; z < size; z++) for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size, v = y / size, w = z / size
    let value = 0, amplitude = 0.55
    for (let period = 4; period <= 32; period *= 2) {
      value += valueNoise(u * period, v * period, w * period, period) * amplitude
      amplitude *= 0.5
    }
    const mid = worley(u * 8, v * 8, w * 8, 8)
    shape[index] = value * 0.55 + (worley(u * 4, v * 4, w * 4, 4) * 0.65 + mid * 0.35) * 0.5
    detail[index++] = mid * 0.6 + worley(u * 16, v * 16, w * 16, 16) * 0.4
  }
  const r = normalize(shape), g = normalize(detail)
  const data = new Uint8Array(count * 2)
  for (let i = 0; i < count; i++) {
    data[i * 2] = Math.round(r[i] * 255)
    data[i * 2 + 1] = Math.round(g[i] * 255)
  }
  return data
}
