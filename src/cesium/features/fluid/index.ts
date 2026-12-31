import {
  Cartesian2, Cartesian3, Cartographic, Color, ComputeCommand, ConstantPositionProperty, Matrix4, PixelDatatype, PixelFormat,
  PostProcessStage, Sampler, ScreenSpaceEventType, ShaderSource, Texture, Transforms, sampleTerrain,
} from 'cesium'
import type { FeatureSetup } from '@/cesium/types'
import { STEP, WATER } from './shaders'

const N = 128, SIDE = 3000
const setup: FeatureSetup = async (ctx, params) => {
  const { scene } = ctx
  const context = (scene as unknown as { context: { colorBufferFloat: boolean } }).context
  if (!context.colorBufferFloat) throw new Error('此设备不支持浮点渲染，请换用支持 WebGL 2 浮点颜色缓冲的浏览器')
  const frame = Transforms.eastNorthUpToFixedFrame(Cartesian3.fromDegrees(103.585, 31.005, 800))
  const local = Matrix4.inverseTransformation(frame, new Matrix4())
  const world = (x: number, y: number) => Matrix4.multiplyByPoint(frame,
    new Cartesian3((x - 0.5) * SIDE, (y - 0.5) * SIDE, 0), new Cartesian3())
  const samples = Array.from({ length: N * N }, (_, i) => Cartographic.fromCartesian(world((i % N + 0.5) / N, (Math.floor(i / N) + 0.5) / N)))
  await ctx.guard(sampleTerrain(ctx.viewer.terrainProvider, 13, samples))
  const data = new Float32Array(N * N * 4)
  samples.forEach((p, i) => {
    if (!Number.isFinite(p.height)) throw new Error('山谷地形不完整，请检查网络后重试')
    data[i * 4] = p.height
  })
  const textures = [0, 1].map(() => new Texture({
    context, width: N, height: N, pixelFormat: PixelFormat.RGBA, pixelDatatype: PixelDatatype.FLOAT,
    source: { width: N, height: N, arrayBufferView: data }, flipY: false, sampler: Sampler.NEAREST,
  }))
  ctx.onDispose(() => textures.forEach(t => { if (!t.isDestroyed()) t.destroy() }))
  const source = new Cartesian2(0.35, 0.68)
  let init = 1, time = 0, last = performance.now(), pending = 0
  const commands = textures.map((input, i) => new ComputeCommand({
    fragmentShaderSource: new ShaderSource({ sources: [STEP] }), outputTexture: textures[1 - i],
    uniformMap: { u_state: () => input, u_source: () => source, u_rate: () => params.inflow,
      u_spread: () => params.spread, u_init: () => init },
  }))
  let disposed = false
  ctx.addPrimitive({
    update(state: { passes: { render: boolean }; commandList: unknown[] }) {
      if (!state.passes.render) return
      const now = performance.now(), delta = Math.min((now - last) / 1000, 0.25)
      last = now
      if (init) { state.commandList.push(...commands); return }
      if (params.pause) return
      time += delta
      pending += delta * 30
      while (pending >= 1) { state.commandList.push(...commands); pending-- }
    },
    isDestroyed: () => disposed, destroy() { disposed = true },
  })
  ctx.listen(scene.postRender, () => { init = 0 })
  const transform = new Matrix4()
  ctx.addPostProcess(new PostProcessStage({ fragmentShader: WATER, uniforms: {
    u_water: () => textures[0], u_time: () => time, u_size: SIDE, u_opacity: () => params.opacity,
    u_eyeToLocal: () => Matrix4.multiply(local, scene.camera.inverseViewMatrix, transform),
  } }))
  ctx.addEntity({ polyline: { positions: [world(0, 0), world(1, 0), world(1, 1), world(0, 1), world(0, 0)],
    clampToGround: true, width: 2, material: Color.WHITE.withAlpha(0.7) } })
  const pin = ctx.addEntity({ point: { pixelSize: 12, color: Color.ORANGE, outlineColor: Color.WHITE, outlineWidth: 2,
    disableDepthTestDistance: Infinity } })
  const reset = () => {
    const p = samples[Math.floor(source.y * N) * N + Math.floor(source.x * N)]
    pin.position = new ConstantPositionProperty(Cartesian3.fromRadians(p.longitude, p.latitude, p.height + 5))
    ctx.report([{ label: '水源高程', value: `${p.height.toFixed(1)} m` }, { label: '推演范围', value: '3 × 3 km' }])
    init = 1; time = pending = 0; params.pause = false
  }
  ctx.onInput(ScreenSpaceEventType.LEFT_CLICK, ({ position }) => {
    const ray = scene.camera.getPickRay(position)
    const hit = ray && scene.globe.pick(ray, scene)
    if (!hit) return
    const p = Matrix4.multiplyByPoint(local, hit, new Cartesian3())
    if (Math.max(Math.abs(p.x), Math.abs(p.y)) >= SIDE / 2) return
    source.x = p.x / SIDE + 0.5; source.y = p.y / SIDE + 0.5
    reset()
  })
  reset()
  return { actions: { reset, clear() { init = 2; params.pause = true; time = pending = 0 } } }
}
export default setup
