import {
  Cartesian2, Cartesian3, Ellipsoid, PostProcessStage, PostProcessStageComposite, PostProcessStageSampleMode, type PerspectiveFrustum,
} from 'cesium'
import type { FeatureSetup } from '@/cesium/types'
import { beijingTime } from '@/cesium/lib/beijingTime'
import { presets, qualityOf, type Quality } from '@/lib/quality'
import { motionTime } from '@/lib/motionTime'
import { COMPOSITE } from './composite'
import { MARCH } from './march'
import { loadCloudTextures } from './textures'

const smoothstep = (from: number, to: number, value: number) => {
  const t = Math.min(Math.max((value - from) / (to - from), 0), 1)
  return t * t * (3 - 2 * t)
}
/** 风速为 1 时赤道上空的云每秒飘过的米数。 */
const DRIFT = 5.4
/** 卷云比主云层顶部高出的米数。 */
const CIRRUS_GAP = 3600

const setup: FeatureSetup = async (ctx, params) => {
  const { scene } = ctx
  const textures = await ctx.guard(loadCloudTextures((scene as any).context, ctx.signal), (value) => value.destroy())
  ctx.onDispose(() => textures.destroy())

  const radii = Ellipsoid.WGS84.radii
  const top = () => params.base + params.thickness
  const cirrus = () => top() + CIRRUS_GAP
  /** 0 为近处，1 为太空：远处不再需要抖动和消抖滤波。 */
  const distant = () => smoothstep(6e5, 2.2e6, scene.camera.positionCartographic.height)
  const inverseRadii = (h: number) => new Cartesian3(1 / (radii.x + h), 1 / (radii.y + h), 1 / (radii.z + h))
  const shellC = (h: number) => {
    const p = scene.camera.positionWC
    return (p.x / (radii.x + h)) ** 2 + (p.y / (radii.y + h)) ** 2 + (p.z / (radii.z + h)) ** 2 - 1
  }
  ctx.set(ctx.viewer.clock, 'currentTime', beijingTime(params.hour))
  ctx.set(scene.globe, 'enableLighting', true)
  // 压低底图的亮度和艳度，白云才能从陆地和海面上跳出来。
  const base = ctx.viewer.imageryLayers.get(0)
  ctx.set(base, 'brightness', 0.8)
  ctx.set(base, 'saturation', 0.72)
  ctx.set(base, 'contrast', 1.14)
  const time = motionTime(performance.now(), params.wind)
  function createPass(quality: Quality) {
    const { steps, scale } = presets[quality]
    const march = new PostProcessStage({
      name: 'lab_clouds_march',
      fragmentShader: MARCH,
      textureScale: scale,
      uniforms: {
        u_noise: () => textures.noise,
        u_cover: () => textures.cover,
        u_invRadiiBase: () => inverseRadii(params.base),
        u_invRadiiTop: () => inverseRadii(top()),
        u_invRadiiCirrus: () => inverseRadii(cirrus()),
        u_shellC: () => new Cartesian3(shellC(params.base), shellC(top()), shellC(cirrus())),
        u_distant: distant,
        u_thickness: () => params.thickness,
        u_coverage: () => params.coverage,
        u_density: () => params.density,
        u_time: () => time(performance.now()),
        u_spin: () => {
          const angle = (time(performance.now()) * DRIFT) / radii.x
          return new Cartesian2(Math.cos(angle), Math.sin(angle))
        },
        // 太空里云层只有几个像素厚，用不着满步数。
        u_steps: () => Math.round(steps * (1 - 0.55 * distant())),
        u_pixelAngle: () => (2 * Math.tan((scene.camera.frustum as PerspectiveFrustum).fovy! / 2)) / (scene.drawingBufferHeight * scale),
        u_cameraHeight: () => scene.camera.positionCartographic.height,
      },
    })
    const composite = new PostProcessStage({
      name: 'lab_clouds_composite',
      fragmentShader: COMPOSITE,
      sampleMode: PostProcessStageSampleMode.LINEAR,
      uniforms: { u_clouds: march.name, u_distant: distant },
    })
    return new PostProcessStageComposite({
      name: 'lab_clouds', stages: [march, composite], inputPreviousStageTexture: false,
    })
  }
  const replace = ctx.postProcessSlot()
  const onQuality = (quality: Quality) => replace(createPass(quality))
  onQuality(qualityOf(params.quality))
  return {
    onQuality,
    onParam(key, value) {
      if (key === 'wind') time(performance.now(), value as number)
      if (key === 'hour') ctx.viewer.clock.currentTime = beijingTime(value as number)
    },
  }
}

export default setup
