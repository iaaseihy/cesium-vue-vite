const WIDTH = 96
const HEIGHT = 96
const DEPTH = 48

/** 程序生成的演示标量场：两股随风弯曲的羽流。接入真实数据时返回同样结构的 R8 数组即可。 */
export function createDemoField() {
  const data = new Uint8Array(WIDTH * HEIGHT * DEPTH)
  const plume = (x: number, y: number, z: number, cx: number, cy: number, power: number) => {
    const dx = x - cx - z * z * 0.42 - Math.sin(z * 9) * 0.02
    const dy = y - cy - z * 0.16 - Math.cos(z * 7) * 0.02
    const radius = 0.055 + z * 0.2
    return power * Math.exp(-(dx * dx + dy * dy) / (2 * radius * radius)) * (1 - z * 0.55)
  }
  let index = 0
  for (let k = 0; k < DEPTH; k++) for (let j = 0; j < HEIGHT; j++) for (let i = 0; i < WIDTH; i++) {
    const x = i / (WIDTH - 1), y = j / (HEIGHT - 1), z = k / (DEPTH - 1)
    const ripple = 0.05 * Math.sin(x * 21 + z * 8) * Math.cos(y * 17 - z * 11)
    const value = plume(x, y, z, 0.3, 0.38, 1) + plume(x, y, z, 0.42, 0.66, 0.72)
    data[index++] = Math.round(Math.min(1, Math.max(0, value * (1 + ripple * 4))) * 255)
  }
  return { data, width: WIDTH, height: HEIGHT, depth: DEPTH }
}
