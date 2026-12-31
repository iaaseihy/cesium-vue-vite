// 在浏览器里运行：生成树木网格、叶片图集、树皮和远景多角度贴图。由 bake.mjs 调用。
import * as THREE from 'three'
import { encode, growTree } from './geometry.js'

const CELL = 256
const SCALE = 3
const AZIMUTHS = 8
const ELEVATIONS = [4, 32, 66]
const COLUMNS = 16

/** 顺序就是树种编号。middle 为中景网格保留的枝条级别和叶片抽稀倍数。 */
const SPECIES = [
  { id: 'spruce', preset: 'Pine Medium', seed: 13977, height: 21, leaf: 'pine', bark: 'pine', tint: [0.80, 0.98, 0.84], middle: [0, 2] },
  { id: 'pine', preset: 'Pine Large', seed: 4021, height: 26, leaf: 'pine', bark: 'pine', tint: [0.92, 1.0, 0.74], middle: [0, 2] },
  { id: 'oak', preset: 'Oak Medium', seed: 35729, height: 15, leaf: 'oak', bark: 'oak', tint: [0.86, 0.98, 0.72], middle: [1, 4] },
  { id: 'ash', preset: 'Ash Medium', seed: 36330, height: 18, leaf: 'ash', bark: 'oak', tint: [0.92, 1.0, 0.80], middle: [1, 4] },
  { id: 'birch', preset: 'Aspen Medium', seed: 24601, height: 17, leaf: 'aspen', bark: 'birch', tint: [1.0, 1.0, 0.70], middle: [1, 3] },
  { id: 'bush', preset: 'Bush 1', seed: 45590, height: 2.6, leaf: 'ash', bark: 'oak', tint: [0.90, 1.0, 0.72], middle: [1, 4] },
]

const VERTEX = /* glsl */ `
attribute vec4 look;
attribute float sky;
varying vec2 v_uv; varying vec4 v_look; varying vec3 v_normal; varying float v_sky;
void main() {
  v_uv = uv; v_look = look; v_sky = sky;
  v_normal = normalize(mat3(viewMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}`
const FRAGMENT = /* glsl */ `
uniform sampler2D leaves; uniform sampler2D bark; uniform bool normals;
varying vec2 v_uv; varying vec4 v_look; varying vec3 v_normal; varying float v_sky;
void main() {
  bool leaf = v_look.a > 0.5;
  vec4 texel = leaf ? texture2D(leaves, v_uv) : vec4(texture2D(bark, v_uv).rgb, 1.0);
  if (texel.a < 0.3) discard;
  texel.rgb /= texel.a;
  vec3 n = normalize(v_normal);
  gl_FragColor = normals ? vec4(n.xy * 0.5 + 0.5, v_sky, 1.0) : vec4(texel.rgb * v_look.rgb, 1.0);
}`

const image = async (url) => { const i = new Image(); i.src = url; await i.decode(); return i }
const canvas = (width, height) => Object.assign(document.createElement('canvas'), { width, height })
const toBase64 = (buffer) => {
  let text = ''
  for (const byte of new Uint8Array(buffer)) text += String.fromCharCode(byte)
  return btoa(text)
}
const toWebp = async (source, quality) => {
  const blob = await new Promise((resolve) => { source.toBlob(resolve, 'image/webp', quality) })
  return toBase64(await blob.arrayBuffer())
}

function toGeometry({ rows, indices }) {
  const geometry = new THREE.BufferGeometry()
  const attribute = (name, size, pick) => geometry.setAttribute(name, new THREE.BufferAttribute(new Float32Array(rows.flatMap(pick)), size))
  attribute('position', 3, (r) => r.p)
  attribute('normal', 3, (r) => r.n)
  attribute('uv', 2, (r) => r.uv)
  attribute('look', 4, (r) => r.c.map((x) => x / 255))
  attribute('sky', 1, (r) => [r.sky])
  geometry.setIndex(indices)
  return geometry
}

window.bake = async (sources) => {
  const files = {}
  const leaves = canvas(1024, 1024)
  for (const [name, x, y] of [['ash', 0, 0], ['aspen', 1, 0], ['oak', 0, 1], ['pine', 1, 1]]) {
    const context = leaves.getContext('2d')
    // 白杨贴图是秋天的黄叶，转成夏天的绿色。
    context.filter = name === 'aspen' ? 'hue-rotate(48deg) saturate(0.62) brightness(0.86)' : 'none'
    context.drawImage(await image(sources.leaves[name]), x * 512, y * 512, 512, 512)
  }
  files['leaves.webp'] = await toWebp(leaves, 0.86)
  const barks = {}
  for (const name of ['oak', 'pine', 'birch']) {
    const c = canvas(512, 512)
    c.getContext('2d').drawImage(await image(sources.bark[name]), 0, 0, 512, 512)
    files[`bark-${name}.webp`] = await toWebp(c, 0.8)
    barks[name] = new THREE.CanvasTexture(c)
    barks[name].wrapS = barks[name].wrapT = THREE.RepeatWrapping
  }
  const leafTexture = new THREE.CanvasTexture(leaves)
  leafTexture.flipY = false
  // 先乘透明度再缩小，叶片边缘才不会混进黑色。
  leafTexture.premultiplyAlpha = true
  leafTexture.anisotropy = 4

  const renderer = new THREE.WebGLRenderer({ alpha: true, preserveDrawingBuffer: true })
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace
  renderer.setSize(CELL * SCALE, CELL * SCALE, false)
  renderer.setClearColor(0, 0)
  const rows = Math.ceil((SPECIES.length * AZIMUTHS * ELEVATIONS.length) / COLUMNS)
  const atlases = { 'impostor-color.webp': canvas(COLUMNS * CELL, rows * CELL), 'impostor-normal.webp': canvas(COLUMNS * CELL, rows * CELL) }

  const catalog = [], chunks = []
  let offset = 0, cell = 0
  const add = (mesh) => {
    const data = encode(mesh)
    const entry = { vertexOffset: offset, vertexCount: mesh.rows.length, indexOffset: offset + mesh.rows.length * 28, indexCount: mesh.indices.length }
    chunks.push(new Uint8Array(data))
    offset += data.byteLength
    return entry
  }
  for (const species of SPECIES) {
    const tree = growTree(species)
    const middle = tree.pack(...species.middle)
    const radius = Math.max(...tree.near.rows.map((r) => Math.hypot(r.p[0], r.p[1] - species.height / 2, r.p[2]))) * 1.01
    catalog.push({ id: species.id, bark: species.bark, height: species.height, radius: +radius.toFixed(3), crown: +tree.crown.toFixed(3), near: add(tree.near), middle: add(middle) })

    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX, fragmentShader: FRAGMENT, side: THREE.DoubleSide,
      uniforms: { leaves: { value: leafTexture }, bark: { value: barks[species.bark] }, normals: { value: false } },
    })
    const scene = new THREE.Scene().add(new THREE.Mesh(toGeometry(tree.near), material))
    const camera = new THREE.OrthographicCamera(-radius, radius, radius, -radius, 0.1, radius * 6)
    for (const elevation of ELEVATIONS) for (let a = 0; a < AZIMUTHS; a++) {
      const e = THREE.MathUtils.degToRad(elevation), t = (a / AZIMUTHS) * Math.PI * 2
      camera.position.set(Math.sin(t) * Math.cos(e), Math.sin(e), Math.cos(t) * Math.cos(e)).multiplyScalar(radius * 3)
      camera.position.y += species.height / 2
      camera.lookAt(0, species.height / 2, 0)
      const x = (cell % COLUMNS) * CELL, y = Math.floor(cell / COLUMNS) * CELL
      for (const [name, normals] of [['impostor-color.webp', false], ['impostor-normal.webp', true]]) {
        material.uniforms.normals.value = normals
        renderer.render(scene, camera)
        const target = atlases[name].getContext('2d')
        target.imageSmoothingQuality = 'high'
        target.drawImage(renderer.domElement, x, y, CELL, CELL)
      }
      cell++
    }
    console.log(species.id, tree.near.indices.length / 3, middle.indices.length / 3)
  }
  for (const [name, source] of Object.entries(atlases)) files[name] = await toWebp(source, name.includes('normal') ? 0.9 : 0.86)
  const mesh = new Uint8Array(offset)
  let at = 0
  for (const chunk of chunks) { mesh.set(chunk, at); at += chunk.length }
  files['trees.bin'] = toBase64(mesh.buffer)
  return { catalog, files }
}
window.loaded = true
