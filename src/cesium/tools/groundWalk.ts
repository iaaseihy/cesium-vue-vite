import { Cartesian3, Cartographic, Math as CesiumMath, sampleTerrainMostDetailed } from 'cesium'
import type { FeatureContext } from '@/cesium/engine/FeatureContext'
import { METERS_PER_DEGREE } from '@/lib/geo'
import { isTyping } from '@/lib/typing'
import { advance, groundAt, type Pose } from '@/lib/walk'

const half = 24, step = 8, size = half * 2 + 1
const limit = (half - 2) * step

export async function groundWalk(ctx: FeatureContext, params: Record<string, any>, lng: number, lat: number) {
  const { scene, signal } = ctx
  const origin = { east: 0, north: 0, heading: 0, pitch: params.range ? -0.03 : -0.12 }
  const pose: Pose = { ...origin }
  const scale = METERS_PER_DEGREE * Math.cos(CesiumMath.toRadians(lat))
  const coord = (x: number, y: number) => Cartographic.fromDegrees(lng + x / scale, lat + y / METERS_PER_DEGREE)
  const grid = Array.from({ length: size * size }, (_, i) => coord((i % size - half) * step, (Math.floor(i / size) - half) * step))
  await ctx.guard(sampleTerrainMostDetailed(ctx.viewer.terrainProvider, grid))
  const heights = grid.map(p => p.height)
  if (!heights.every(Number.isFinite)) throw new Error('步行区地形未加载完整，请检查网络后重试')
  const position = (x: number, y: number, offset = 0) => {
    const p = coord(x, y)
    const sampled = groundAt(heights, size, half + x / step, half + y / step)
    const visible = scene.globe.getHeight(p)
    const ground = visible !== undefined && Math.abs(visible - sampled) < 10 ? visible : sampled
    return Cartesian3.fromRadians(p.longitude, p.latitude, ground + offset)
  }
  const keys = new Set<string>()
  ctx.set(scene.screenSpaceCameraController, 'enableInputs', false)
  ctx.set(scene.screenSpaceCameraController, 'enableCollisionDetection', false)
  const down = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey || !/^(Key[WASD]|Arrow(Left|Right|Up|Down))$/.test(e.code)) return
    if (isTyping(e) || (e.target instanceof HTMLInputElement && e.code.startsWith('Arrow'))) return
    e.preventDefault()
    keys.add(e.code)
  }
  window.addEventListener('keydown', down, { signal })
  window.addEventListener('keyup', e => keys.delete(e.code), { signal })
  window.addEventListener('blur', () => keys.clear(), { signal })
  scene.canvas.addEventListener('pointermove', e => {
    if (!(e.buttons & 1)) return
    pose.heading += e.movementX * 0.004
    pose.pitch = CesiumMath.clamp(pose.pitch - e.movementY * 0.004, params.range ? -0.25 : -1.1, params.range ? 0.15 : 0.9)
  }, { signal })
  let travelled = 0, last = performance.now(), lastReport = 0
  let update: ((point: Cartesian3, moving: boolean) => void) | undefined
  const key = (k: string) => Number(keys.has(k))
  ctx.listen(scene.preUpdate, () => {
    const now = performance.now(), seconds = Math.min(0.25, (now - last) / 1000)
    last = now
    pose.heading += seconds * 1.4 * (key('ArrowRight') - key('ArrowLeft'))
    const forward = Math.max(key('KeyW'), key('ArrowUp'), Number(params.auto)) - Math.max(key('KeyS'), key('ArrowDown'))
    const next = advance(pose, forward, key('KeyD') - key('KeyA'), params.speed * seconds, limit)
    pose.east = next.east
    pose.north = next.north
    travelled += next.distance
    const point = position(pose.east, pose.north)
    const range = params.range ?? 0
    const x = pose.east - Math.sin(pose.heading) * range, y = pose.north - Math.cos(pose.heading) * range
    const eye = position(x, y, params.eye + range * 0.18)
    const rise = Cartographic.fromCartesian(eye).height - Cartographic.fromCartesian(point).height
    const pitch = range ? pose.pitch - Math.atan2(rise - params.eye, range) : pose.pitch
    scene.camera.setView({ destination: eye, orientation: { heading: pose.heading, pitch: CesiumMath.clamp(pitch, -1.5, 1.5), roll: 0 } })
    update?.(point, next.distance > 0)
    if (now - lastReport > 250) {
      lastReport = now
      const boundary = Math.max(Math.abs(pose.east), Math.abs(pose.north)) >= limit
      ctx.report([{ label: '步行距离', value: `${travelled.toFixed(1)} m` },
        ...(params.renderer ? [{ label: '角色渲染', value: params.renderer }] : []),
        { label: '方位', value: `${CesiumMath.toDegrees(CesiumMath.zeroToTwoPi(pose.heading)).toFixed(0)}°` },
        { label: '当前位置', value: boundary ? '到达边界，请转向' : `东 ${pose.east.toFixed(0)} / 北 ${pose.north.toFixed(0)} m` }])
    }
  })
  return { pose, position, onStep(fn: NonNullable<typeof update>) { update = fn },
    reset() { Object.assign(pose, origin); keys.clear(); params.auto = false; travelled = 0 } }
}
