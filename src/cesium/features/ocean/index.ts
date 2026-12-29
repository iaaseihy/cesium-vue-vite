import { Cartesian3, Color, Material, Matrix4, Transforms } from 'cesium'
import { beijingTime } from '@/cesium/lib/beijingTime'
import type { FeatureSetup } from '@/cesium/types'
import { WATER } from './shader'
import { TILES, WaveField } from './WaveField'

/** 相机离开原点这么远就重设局部坐标系，保证坐标精度，也让波面始终贴着当地海平面。 */
const REBASE_DISTANCE = 60000

const setup: FeatureSetup = (ctx, params) => {
  const { scene, viewer } = ctx
  const { globe, camera } = scene
  const field = new WaveField((scene as any).context)
  field.setWind(params.wind, params.direction)
  const material = new Material({
    translucent: false,
    fabric: {
      uniforms: {
        swell: Material.DefaultImageId, chop: Material.DefaultImageId, ripple: Material.DefaultImageId,
        cameraTileA: { x: 0, y: 0, z: 0, w: 0 }, cameraTileB: { x: 0, y: 0, z: 0, w: 0 },
        east: new Cartesian3(1, 0, 0), north: new Cartesian3(0, 1, 0),
        windSpeed: params.wind, foamAmount: params.foam, opacity: params.opacity,
        deepColor: Color.fromCssColorString(params.deepColor), scatterColor: Color.fromCssColorString(params.scatterColor),
      },
      source: WATER,
    },
  })
  Object.assign(material.uniforms, { swell: field.textures[0], chop: field.textures[1], ripple: field.textures[2] })
  ctx.onDispose(() => material.destroy())
  scene.primitives.add(field)
  ctx.onDispose(() => scene.primitives.remove(field))
  ctx.set(globe, 'material', material)
  ctx.set(globe, 'showWaterEffect', false)
  ctx.set(globe, 'enableLighting', true)
  ctx.set(viewer.clock, 'currentTime', beijingTime(params.hour))

  const origin = new Cartesian3(), toLocal = new Matrix4(), local = new Cartesian3()
  const wrap = (value: number, size: number) => ((value % size) + size) % size
  const started = performance.now()
  ctx.listen(scene.preUpdate, () => {
    field.time = ((performance.now() - started) / 1000) * params.speed
    const { uniforms } = material
    if (Cartesian3.distance(camera.positionWC, origin) > REBASE_DISTANCE) {
      Cartesian3.clone(camera.positionWC, origin)
      const frame = Transforms.eastNorthUpToFixedFrame(origin)
      Matrix4.inverseTransformation(frame, toLocal)
      Cartesian3.fromElements(frame[0], frame[1], frame[2], uniforms.east)
      Cartesian3.fromElements(frame[4], frame[5], frame[6], uniforms.north)
    }
    const { x, y } = Matrix4.multiplyByPoint(toLocal, camera.positionWC, local)
    uniforms.cameraTileA = { x: wrap(x, TILES[0]), y: wrap(y, TILES[0]), z: wrap(x, TILES[1]), w: wrap(y, TILES[1]) }
    uniforms.cameraTileB = { x: wrap(x, TILES[2]), y: wrap(y, TILES[2]), z: x, w: y }
  })
  return {
    onParam(key, value) {
      if (key === 'wind' || key === 'direction') field.setWind(params.wind, params.direction)
      if (key === 'wind') material.uniforms.windSpeed = value
      if (key === 'foam') material.uniforms.foamAmount = value
      if (key === 'opacity') material.uniforms.opacity = value
      if (key === 'hour') viewer.clock.currentTime = beijingTime(value as number)
      if (key === 'deepColor' || key === 'scatterColor') material.uniforms[key] = Color.fromCssColorString(value as string)
    },
  }
}

export default setup
