import {
  CallbackProperty, Cartesian2, Cartesian3, CircleEmitter, Color, JulianDate, Math as CesiumMath, Matrix3, Matrix4,
  Model, ParticleSystem, Transforms, type Particle,
} from 'cesium'
import type { FeatureSetup } from '@/cesium/types'
import { damLevel } from '@/lib/damLevel'
import { formatHeight } from '@/lib/format'

function spray(i: number) {
  const outlet = Cartesian3.fromDegrees(109.00086, 30.93655 - (i % 4) * 0.000447, i < 4 ? 296 : 225)
  const gravity = Cartesian3.multiplyByScalar(Cartesian3.normalize(outlet, new Cartesian3()), -9.8, new Cartesian3())
  const scratch = new Cartesian3()
  return new ParticleSystem({
    modelMatrix: Transforms.eastNorthUpToFixedFrame(outlet),
    emitterModelMatrix: Matrix4.fromRotationTranslation(Matrix3.fromRotationY(1.73)),
    emitter: new CircleEmitter(i < 4 ? 8 : 5), image: '/textures/dam/smoke.png',
    imageSize: new Cartesian2(13, 13), sizeInMeters: true, startScale: 1, endScale: 2.8,
    startColor: Color.fromCssColorString('#a6e9ff').withAlpha(0.84), endColor: Color.WHITE.withAlpha(0.38),
    minimumSpeed: 32, maximumSpeed: 40, particleLife: i < 4 ? 4.5 : 3.1,
    updateCallback(p: Particle, dt: number) {
      Cartesian3.add(p.velocity, Cartesian3.multiplyByScalar(gravity, dt, scratch), p.velocity)
    },
  })
}

const setup: FeatureSetup = async (ctx, params) => {
  const root = Transforms.eastNorthUpToFixedFrame(Cartesian3.fromDegrees(109.007, 30.929, 170))
  Matrix4.multiplyByScale(root, new Cartesian3(1, 2, 1), root)
  Matrix4.multiplyByMatrix3(root, Matrix3.fromRotationZ(CesiumMath.toRadians(-87)), root)
  const load = async (path: string) => {
    const model = await ctx.guard(Model.fromGltfAsync({ url: `/data/dam/${path}.gltf`, modelMatrix: root }), m => m.destroy())
    return ctx.addPrimitive(model)
  }
  await ctx.guard(load('34-3/1'))
  const guards = await ctx.guard(Promise.all(Array.from({ length: 8 }, (_, i) => load(`sluicegates/${i + 1}`))))
  const jets = guards.map((_, i) => ctx.addPrimitive(spray(i)))
  const response = await ctx.guard(fetch('/data/dam/water.json', { signal: ctx.signal }))
  if (!response.ok) throw new Error('无法读取水域边界，请检查水坝数据文件')
  const { features } = await ctx.guard(response.json())
  let open = true, levels = { up: params.upper, down: params.lower }
  for (const { properties, geometry } of features) {
    const upstream = properties.FID === 0
    const positions = geometry.coordinates[0].map(([x, y]: number[]) => Cartesian3.fromDegrees(x, y))
    ctx.addEntity({ polygon: {
      hierarchy: positions, height: 0,
      extrudedHeight: new CallbackProperty(() => upstream ? levels.up : levels.down, false),
      material: Color.fromCssColorString(upstream ? '#287fa1' : '#209aad').withAlpha(0.88),
    } })
  }
  ctx.set(ctx.viewer.clock, 'currentTime', JulianDate.clone(ctx.viewer.clock.currentTime))
  ctx.set(ctx.viewer.clock, 'shouldAnimate', true)
  let rate = 0
  const report = () => ctx.report([
    { label: '上游 / 下游', value: `${formatHeight(levels.up)} / ${formatHeight(levels.down)}` },
    { label: '水位差', value: formatHeight(levels.up - levels.down) },
    { label: '闸门状态', value: rate ? '泄洪中' : '已关闭' },
  ])
  const apply = () => {
    const opening = open && levels.up > levels.down ? params.opening / 100 : 0
    rate = params.gates === 'all' ? opening : opening / 2
    guards.forEach((gate, i) => {
      const active = params.gates === 'all' || params.gates === (i < 4 ? 'upper' : 'lower')
      const fraction = active ? opening : 0
      const offset = new Cartesian3(0, 0, -fraction * (i < 4 ? 8 : 13))
      gate.modelMatrix = Matrix4.multiplyByTranslation(root, offset, new Matrix4())
      jets[i].show = fraction > 0
      jets[i].emissionRate = fraction * 72
    })
    report()
  }
  const reset = () => { levels = { up: params.upper, down: params.lower }; apply() }
  apply()
  let last = performance.now()
  ctx.listen(ctx.scene.preUpdate, () => {
    const now = performance.now(), seconds = (now - last) / 1000
    if (seconds < 0.1) return
    last = now
    if (!rate) return
    levels = damLevel(levels.up, levels.down, rate, seconds)
    if (levels.up <= levels.down) apply()
    else report()
  })
  return {
    onParam(key) { if (key === 'upper' || key === 'lower') reset(); else apply() },
    actions: { toggle() { open = !open; apply() }, reset },
  }
}
export default setup
