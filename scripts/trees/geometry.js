// 用 ez-tree 生成一棵树，整理成森林渲染器要的顶点格式，并烘焙每个顶点的天空可见度和受光方向。
import * as THREE from 'three'
import { Tree, TreePreset } from '@dgreenheck/ez-tree'

const LEAF_CELLS = { ash: [0, 0], aspen: [1, 0], oak: [0, 1], pine: [1, 1] }
const DIRECTIONS = Array.from({ length: 26 }, (_, i) => {
  const y = 1 - (1.35 * (i + 0.5)) / 26, r = Math.sqrt(1 - y * y), a = i * 2.399963
  return [Math.cos(a) * r, y, Math.sin(a) * r]
})

/** 用体素统计枝叶密度，沿多个方向步进，得到这一点能看到多少天空、主要朝哪边。 */
function createSkylight(centers, areas, size, opacity) {
  const N = 26, cell = size / N
  const grid = new Float32Array(N ** 3)
  const at = (x, y, z) => {
    const i = Math.floor(x / cell + N / 2), j = Math.floor(y / cell), k = Math.floor(z / cell + N / 2)
    return i < 0 || j < 0 || k < 0 || i >= N || j >= N || k >= N ? -1 : (j * N + k) * N + i
  }
  centers.forEach(([x, y, z], i) => { const c = at(x, y, z); if (c >= 0) grid[c] += areas[i] / cell ** 3 })
  return (x, y, z) => {
    let sum = 0
    const bent = [0, 0, 0]
    for (const [dx, dy, dz] of DIRECTIONS) {
      let depth = 0
      for (let s = 0.8; s < 12; s += 1) {
        const c = at(x + dx * s * cell, y + dy * s * cell, z + dz * s * cell)
        if (c >= 0) depth += grid[c] * cell
      }
      const seen = Math.exp(-depth * opacity)
      sum += seen
      bent[0] += dx * seen; bent[1] += dy * seen; bent[2] += dz * seen
    }
    return { sky: sum / DIRECTIONS.length, bent }
  }
}

export function growTree({ preset, seed, height, leaf, tint, opacity = 0.42 }) {
  if (!TreePreset[preset]) throw new Error(`没有名为 ${preset} 的预设`)
  const tree = new Tree()
  const ranges = []
  const grow = tree.generateBranch
  tree.generateBranch = function (branch) {
    const start = this.branches.indices.length
    grow.call(this, branch)
    ranges.push({ level: branch.level, start, end: this.branches.indices.length })
  }
  tree.loadPreset(preset)
  tree.options.seed = seed
  ranges.length = 0
  tree.generate()

  const box = new THREE.Box3().setFromBufferAttribute(tree.leavesMesh.geometry.getAttribute('position'))
  const scale = height / box.max.y
  const wood = tree.branchesMesh.geometry, foliage = tree.leavesMesh.geometry
  const leafPositions = Float32Array.from(foliage.getAttribute('position').array, (v) => v * scale)
  const quads = leafPositions.length / 12
  const centers = [], areas = []
  for (let q = 0; q < quads; q++) {
    const p = leafPositions.subarray(q * 12, q * 12 + 12)
    centers.push([0, 1, 2].map((k) => (p[k] + p[k + 3] + p[k + 6] + p[k + 9]) / 4))
    areas.push(Math.hypot(p[0] - p[3], p[1] - p[4], p[2] - p[5]) * Math.hypot(p[3] - p[6], p[4] - p[7], p[5] - p[8]))
  }
  const crown = Math.max(...centers.map(([x, , z]) => Math.hypot(x, z)))
  const skylight = createSkylight(centers, areas, Math.max(height, crown * 2) * 1.05, opacity)
  const random = THREE.MathUtils.seededRandom
  random(seed)

  const pack = (keepWood, every) => {
    const rows = [], indices = []
    const remap = new Map()
    const wp = wood.getAttribute('position').array, wn = wood.getAttribute('normal').array, wu = wood.getAttribute('uv').array
    const repeat = tree.options.bark.textureScale
    for (const range of ranges) {
      if (range.level > keepWood) continue
      for (let i = range.start; i < range.end; i++) {
        const v = wood.index.array[i]
        if (!remap.has(v)) {
          remap.set(v, rows.length)
          const p = [wp[v * 3] * scale, wp[v * 3 + 1] * scale, wp[v * 3 + 2] * scale]
          rows.push({ p, n: [wn[v * 3], wn[v * 3 + 1], wn[v * 3 + 2]], sky: skylight(...p).sky, uv: [wu[v * 2] * repeat.x, wu[v * 2 + 1] / repeat.y], c: [255, 255, 255, 0] })
        }
        indices.push(remap.get(v))
      }
    }
    // 每片叶子是两张交叉的面。抽稀时按片保留，并放大剩下的，树冠的疏密看起来不变。
    const enlarge = Math.sqrt(every) * (every > 1 ? 0.94 : 1)
    const [cx, cy] = LEAF_CELLS[leaf]
    for (let q = 0; q < quads; q++) {
      if (Math.floor(q / 2) % every) continue
      const p = leafPositions.subarray(q * 12, q * 12 + 12)
      const root = [0, 1, 2].map((k) => (p[k + 3] + p[k + 6]) / 2)
      const light = 0.86 + random() * 0.28, warm = (random() - 0.5) * 0.16
      const face = new THREE.Vector3(p[3] - p[0], p[4] - p[1], p[5] - p[2])
        .cross(new THREE.Vector3(p[6] - p[3], p[7] - p[4], p[8] - p[5])).normalize()
      const start = rows.length
      for (let v = 0; v < 4; v++) {
        const position = [0, 1, 2].map((k) => root[k] + (p[v * 3 + k] - root[k]) * enlarge)
        const { sky, bent } = skylight(...position)
        const out = new THREE.Vector3(...bent).normalize()
        const n = out.clone().addScaledVector(face, out.dot(face) < 0 ? -0.4 : 0.4).normalize()
        const u = [[0, 1], [0, 0], [1, 0], [1, 1]][v]
        rows.push({
          p: position, n: n.toArray(), sky,
          uv: [(cx + 0.006 + u[0] * 0.988) / 2, (cy + 0.006 + (1 - u[1]) * 0.988) / 2],
          c: [tint[0] * light * (1 + warm), tint[1] * light, tint[2] * light * (1 - warm), 1].map((x) => Math.min(255, Math.round(x * 255))),
        })
      }
      indices.push(start, start + 1, start + 2, start, start + 2, start + 3)
    }
    if (rows.length > 65535) throw new Error(`${preset} 顶点过多：${rows.length}`)
    return { rows, indices }
  }
  return { height, crown, near: pack(9, 1), pack }
}

/** 28 字节一个顶点：位置 float×3，法线 int8×3 加天空可见度，贴图坐标 float×2，颜色 uint8×3 加叶片标记。 */
export function encode({ rows, indices }) {
  const data = new ArrayBuffer(rows.length * 28 + Math.ceil(indices.length / 2) * 4)
  const f = new Float32Array(data), s = new Int8Array(data), u = new Uint8Array(data)
  rows.forEach((row, i) => {
    f.set(row.p, i * 7)
    s.set([...row.n.map((x) => Math.round(x * 127)), Math.round(row.sky * 127)], i * 28 + 12)
    f.set(row.uv, i * 7 + 4)
    u.set(row.c, i * 28 + 24)
  })
  new Uint16Array(data, rows.length * 28, indices.length).set(indices)
  return data
}
