const RADIUS = 2
const PASSES = 3

/** 对边长为 size 的方形灰度图做一次横向均值滤波，结果转置写入，连做两次即恢复方向。 */
function blurTransposed(source: Float32Array, target: Float32Array, size: number): void {
  const last = size - 1
  for (let y = 0; y < size; y++) {
    const row = y * size
    let sum = 0
    for (let k = -RADIUS; k <= RADIUS; k++) sum += source[row + Math.max(k, 0)]
    for (let x = 0; x < size; x++) {
      target[x * size + y] = sum / (RADIUS * 2 + 1)
      sum += source[row + Math.min(x + RADIUS + 1, last)] - source[row + Math.max(x - RADIUS, 0)]
    }
  }
}

/** 把水面范围图里的台阶状岸线磨圆，直接改写传入的数组。整片水或整片陆地只有一个值，不处理。 */
export function smoothShoreline(mask: Uint8Array): void {
  const size = Math.sqrt(mask.length)
  if (size < 2 || !Number.isInteger(size)) return
  let from = Float32Array.from(mask), to = new Float32Array(mask.length)
  for (let i = 0; i < PASSES * 2; i++) {
    blurTransposed(from, to, size)
    ;[from, to] = [to, from]
  }
  for (let i = 0; i < mask.length; i++) mask[i] = Math.round(from[i])
}
