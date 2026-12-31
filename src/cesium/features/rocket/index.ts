import {
  Cartesian3, Cartographic, Color, HeadingPitchRange, HeadingPitchRoll, Matrix4, Model, Transforms, sampleTerrainMostDetailed,
} from 'cesium'
import type { FeatureSetup } from '@/cesium/types'
import { duration, launchAt } from '@/lib/launch'
import { formatHeight } from '@/lib/format'

const setup: FeatureSetup = async (ctx, params) => {
  const pad = Cartographic.fromDegrees(104.200403, 30.396231)
  await ctx.guard(sampleTerrainMostDetailed(ctx.viewer.terrainProvider, [pad]))
  if (!Number.isFinite(pad.height)) throw new Error('无法定位发射台，请检查地形服务')
  const ground = Cartesian3.fromRadians(pad.longitude, pad.latitude, pad.height)
  const local = Transforms.eastNorthUpToFixedFrame(ground)
  const at = (east: number, z: number) => Matrix4.multiplyByPoint(local, new Cartesian3(east, 0, z), new Cartesian3())
  ctx.addEntity({ position: at(0, 1), cylinder: { length: 4, topRadius: 26, bottomRadius: 28, material: Color.DARKSLATEGRAY } })
  ctx.addEntity({ position: at(0, 3.1), ellipse: {
    semiMajorAxis: 19, semiMinorAxis: 19, height: pad.height + 3.1, material: Color.ORANGE.withAlpha(0.8),
  } })
  const rocket = ctx.addPrimitive(await ctx.guard(Model.fromGltfAsync({
    url: '/data/launchvehicle.glb', modelMatrix: local, minimumPixelSize: 40,
  }), model => model.destroy()))
  const { camera } = ctx.scene
  let playing = false, time = params.time, last = performance.now(), dirty = true
  const apply = () => {
    const { east, height, tilt, stages, phase } = launchAt(time)
    const center = at(east, 35 + height)
    rocket.modelMatrix = Transforms.headingPitchRollToFixedFrame(center, new HeadingPitchRoll(0, Math.PI / 2 - tilt, 0))
    if (rocket.ready) {
      for (const [key, value] of Object.entries(stages)) rocket.setArticulationStage(key, value)
      rocket.applyArticulations()
    }
    if (params.follow) {
      camera.cancelFlight()
      const target = at(east, height + (time > 40 ? 50 : 35))
      camera.lookAt(target, new HeadingPitchRange(0.32, -0.2, time > 43 ? 100 : 166))
      camera.lookAtTransform(Matrix4.IDENTITY)
    }
    ctx.report([{ label: '飞行阶段', value: phase }, { label: '相对高度', value: formatHeight(height) },
      { label: '播放状态', value: playing ? '播放中' : '暂停' }])
  }
  ctx.listen(rocket.readyEvent, () => { dirty = true })
  ctx.listen(ctx.scene.preUpdate, () => {
    const now = performance.now()
    if (playing && rocket.ready) {
      time = Math.min(duration, time + (now - last) / 1000 * params.speed)
      params.time = Math.round(time * 10) / 10
      playing = time < duration
      dirty = true
    }
    last = now
    if (dirty) { apply(); dirty = false }
  })
  const launch = () => { params.time = time = 0; playing = dirty = true }
  return { onParam(key) {
    if (key === 'time') { playing = false; time = params.time }
    dirty = true
  }, actions: {
    play() { if (time >= duration) launch(); else { playing = !playing; dirty = true } }, launch,
  } }
}
export default setup
