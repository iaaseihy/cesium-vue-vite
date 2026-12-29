import {
  Cartesian2, Cartesian3, Ellipsoid, PostProcessStage, PostProcessStageComposite, PostProcessStageSampleMode, type PerspectiveFrustum,
} from 'cesium'
import type { FeatureSetup } from '@/cesium/types'
import { beijingTime } from '@/cesium/lib/beijingTime'
import { COMPOSITE, MARCH } from './shader'
import { loadCloudTextures } from './textures'

const STEPS: Record<string, number> = { low: 40, medium: 64, high: 104 }

const setup: FeatureSetup = async (ctx, params) => {
  const { scene } = ctx
  const textures = await ctx.guard(loadCloudTextures((scene as any).context, ctx.signal), (value) => value.destroy())
  ctx.onDispose(() => textures.destroy())

  const radii = Ellipsoid.WGS84.radii
  const top = () => params.base + params.thickness
  const inverseRadii = (h: number) => new Cartesian3(1 / (radii.x + h), 1 / (radii.y + h), 1 / (radii.z + h))
  const shellC = (h: number) => {
    const p = scene.camera.positionWC
    return (p.x / (radii.x + h)) ** 2 + (p.y / (radii.y + h)) ** 2 + (p.z / (radii.z + h)) ** 2 - 1
  }
  ctx.set(ctx.viewer.clock, 'currentTime', beijingTime(params.hour))
  ctx.set(scene.globe, 'enableLighting', true)
  const started = performance.now()
  const march = new PostProcessStage({
    name: 'lab_clouds_march',
    fragmentShader: MARCH,
    textureScale: 0.5,
    uniforms: {
      u_noise: () => textures.noise,
      u_cover: () => textures.cover,
      u_invRadiiBase: () => inverseRadii(params.base),
      u_invRadiiTop: () => inverseRadii(top()),
      u_shellC: () => new Cartesian2(shellC(params.base), shellC(top())),
      u_thickness: () => params.thickness,
      u_coverage: () => params.coverage,
      u_density: () => params.density,
      u_time: () => ((performance.now() - started) / 1000) * params.wind,
      u_steps: () => STEPS[params.quality],
      u_pixelAngle: () => (2 * Math.tan((scene.camera.frustum as PerspectiveFrustum).fovy! / 2)) / (scene.drawingBufferHeight * 0.5),
      u_cameraHeight: () => scene.camera.positionCartographic.height,
    },
  })
  const composite = new PostProcessStage({
    name: 'lab_clouds_composite',
    fragmentShader: COMPOSITE,
    sampleMode: PostProcessStageSampleMode.LINEAR,
    uniforms: { u_clouds: march.name },
  })
  ctx.addPostProcess(new PostProcessStageComposite({
    name: 'lab_clouds', stages: [march, composite], inputPreviousStageTexture: false,
  }))
  return {
    onParam(key, value) {
      if (key === 'hour') ctx.viewer.clock.currentTime = beijingTime(value as number)
    },
  }
}

export default setup
