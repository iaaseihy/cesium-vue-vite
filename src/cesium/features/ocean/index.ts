import { Cartesian2, Cartesian3, Color, Material, Matrix4, Transforms } from 'cesium'
import { beijingTime } from '@/cesium/lib/beijingTime'
import type { FeatureSetup } from '@/cesium/types'
import { presets, qualityOf } from '@/lib/quality'
import { motionTime } from '@/lib/motionTime'
import { WATER } from './shader'
import { TILES, TURNS, WaveField } from './WaveField'

/** 相机离开原点这么远就重设局部坐标系，保证坐标精度，也让波面始终贴着当地海平面。 */
const REBASE_DISTANCE = 60000

const setup: FeatureSetup = (ctx, params) => {
  const { scene, viewer } = ctx
  const { globe, camera } = scene
  const field = new WaveField((scene as any).context)
  const updateWaves = () => field.setWind(params.wind, params.direction, presets[qualityOf(params.quality)].waves)
  updateWaves()
  const material = new Material({
    translucent: false,
    fabric: {
      uniforms: {
        swell: Material.DefaultImageId, chop: Material.DefaultImageId, ripple: Material.DefaultImageId,
        cameraTileA: { x: 0, y: 0, z: 0, w: 0 }, cameraTileB: { x: 0, y: 0, z: 0, w: 0 },
        east: new Cartesian3(1, 0, 0), north: new Cartesian3(0, 1, 0),
        scroll: new Cartesian2(), tide: 0,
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
  /** 相机在第 i 级贴图里的位置，先转到贴图朝向再取模。 */
  const inTile = (i: number, x: number, y: number) => {
    const cos = Math.cos(TURNS[i]), sin = Math.sin(TURNS[i])
    return [wrap(x * cos + y * sin, TILES[i]), wrap(y * cos - x * sin, TILES[i])]
  }
  const time = motionTime(performance.now(), params.speed)
  ctx.listen(scene.preUpdate, () => {
    field.time = time(performance.now())
    const { uniforms } = material
    const direction = (270 - params.direction) * Math.PI / 180 - TURNS[2]
    const travel = field.time * (0.035 + params.wind * 0.004)
    Cartesian2.fromElements(Math.cos(direction) * travel, Math.sin(direction) * travel, uniforms.scroll)
    uniforms.tide = Math.sin(field.time * 1.35)
    if (Cartesian3.distance(camera.positionWC, origin) > REBASE_DISTANCE) {
      Cartesian3.clone(camera.positionWC, origin)
      const frame = Transforms.eastNorthUpToFixedFrame(origin)
      Matrix4.inverseTransformation(frame, toLocal)
      Cartesian3.fromElements(frame[0], frame[1], frame[2], uniforms.east)
      Cartesian3.fromElements(frame[4], frame[5], frame[6], uniforms.north)
    }
    const { x, y } = Matrix4.multiplyByPoint(toLocal, camera.positionWC, local)
    const [a, b, c] = TILES.map((_, i) => inTile(i, x, y))
    uniforms.cameraTileA = { x: a[0], y: a[1], z: b[0], w: b[1] }
    uniforms.cameraTileB = { x: c[0], y: c[1], z: x, w: y }
  })
  return {
    onQuality: updateWaves,
    onParam(key, value) {
      if (key === 'speed') time(performance.now(), value as number)
      if (key === 'wind' || key === 'direction') updateWaves()
      if (key === 'wind') material.uniforms.windSpeed = value
      if (key === 'foam') material.uniforms.foamAmount = value
      if (key === 'opacity') material.uniforms.opacity = value
      if (key === 'hour') viewer.clock.currentTime = beijingTime(value as number)
      if (key === 'deepColor' || key === 'scatterColor') material.uniforms[key] = Color.fromCssColorString(value as string)
    },
  }
}

export default setup
