import {
  Cartesian3, Color, HeadingPitchRoll, JulianDate, Matrix4, Model, ModelAnimationLoop, Transforms,
} from 'cesium'
import type { FeatureSetup } from '@/cesium/types'
import { groundWalk } from '@/cesium/tools/groundWalk'
import { qualityOf } from '@/lib/quality'
import { Forest } from '../forest/Forest'
import { loadForestAssets } from '../forest/assets'
import type { Tree } from '../forest/instances'
import { createHiker } from './hiker'

const setup: FeatureSetup = async (ctx, params) => {
  params.eye = 1.45
  const walk = await ctx.guard(groundWalk(ctx, params, 103.606, 31.005))
  const local = Transforms.eastNorthUpToFixedFrame(walk.position(0, 0))
  const inverse = Matrix4.inverseTransformation(local, new Matrix4())
  const point = (x: number, y: number) => walk.position(x, y, -0.25)
  const trees: Tree[] = []
  for (let i = -9; i <= 9; i++) for (let j = -18; j <= 18; j++) {
    if (!i) continue
    const angle = i * 16.33 + j * 5.38
    const p = point(i * 10 + 3 * Math.sin(angle), j * 10 + 3 * Math.cos(angle))
    trees.push({ position: Matrix4.multiplyByPoint(inverse, p, new Cartesian3()),
      scale: 0.61 + 0.13 * Math.sin(angle), yaw: angle, species: Math.abs(i * 5 + j * 3) % 6,
      tint: [0.5, 0.52, 0.5], crowd: 0.5, normal: [0, 0, 1] })
  }
  // 步道两侧各补一排窄冠树，近处才有林间感。
  for (const side of [-1, 1]) for (let j = -18; j <= 18; j++) {
    const angle = side * 2.7 + j * 5.38
    const p = point(side * (6.5 + 1.2 * Math.sin(angle)), j * 10 + 5 + Math.cos(angle))
    trees.push({ position: Matrix4.multiplyByPoint(inverse, p, new Cartesian3()),
      scale: 0.47 + 0.06 * Math.sin(angle), yaw: angle, species: j % 2 ? 4 : 0,
      tint: [0.5, 0.52, 0.5], crowd: 0.5, normal: [0, 0, 1] })
  }
  const context = (ctx.scene as unknown as { context: object }).context
  const assets = await ctx.guard(loadForestAssets(context, ctx.signal), value => value.destroy())
  ctx.onDispose(() => assets.destroy())
  const grove = ctx.addPrimitive(new Forest(context, assets, trees, local))
  grove.setQuality(qualityOf(params.quality))
  grove.wind = 0.3
  const trail = ctx.addEntity({ polyline: {
    positions: [point(0, -170), point(0, 170)], clampToGround: true, width: 6,
    material: Color.fromCssColorString('#ffe49b').withAlpha(0.75),
  } })
  let xbot: Model | undefined
  try {
    xbot = ctx.addPrimitive(await ctx.guard(
      Model.fromGltfAsync({ url: '/data/models/Xbot.glb', modelMatrix: local }), m => m.destroy()))
  } catch (error) {
    if (ctx.disposed) throw error
  }
  // 椭球小人只在模型文件加载失败时兜底。
  const hiker = xbot ? undefined : await ctx.guard(createHiker(ctx).catch(() => undefined))
  if (!xbot && !hiker) throw new Error('人物模型没有加载成功，请检查网络后重试')
  ctx.set(ctx.viewer.clock, 'currentTime', JulianDate.clone(ctx.viewer.clock.currentTime))
  ctx.set(ctx.viewer.clock, 'shouldAnimate', true)
  let previous = '', phase = 0, last = performance.now()
  const forward = new HeadingPitchRoll()
  walk.onStep((position, moving) => {
    const now = performance.now()
    grove.time = now / 1000
    if (moving) phase += Math.min(now - last, 250) * 0.0035 * params.speed
    last = now
    forward.heading = walk.pose.heading
    if (!xbot) {
      const model = Transforms.headingPitchRollToFixedFrame(position, forward)
      params.renderer = hiker!(model, moving ? Math.sin(phase) : 0) ? '简化人物' : '已中断，请重新打开功能'
      return
    }
    params.renderer = 'Xbot'
    forward.heading -= Math.PI / 2
    xbot.modelMatrix = Transforms.headingPitchRollToFixedFrame(position, forward)
    const name = moving ? (params.speed > 3 ? 'run' : 'walk') : 'idle'
    if (xbot.ready && previous !== name) {
      xbot.activeAnimations.removeAll()
      xbot.activeAnimations.add({ name, loop: ModelAnimationLoop.REPEAT })
      previous = name
    }
  })
  return {
    onQuality(q) { grove.setQuality(q) },
    onParam() { trail.show = params.trail }, actions: { reset: walk.reset },
  }
}
export default setup
