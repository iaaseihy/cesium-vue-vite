import { JulianDate } from 'cesium'
import type { FeatureContext } from '@/cesium/engine/FeatureContext'

/** 压暗底图并打开泛光，让发光的线和面成为主角。退出功能时自动恢复。 */
export function useNightLook(ctx: FeatureContext, brightness = 0.42): void {
  const base = ctx.viewer.imageryLayers.get(0)
  ctx.set(base, 'brightness', brightness)
  ctx.set(base, 'saturation', 0.45)
  ctx.set(ctx.scene.globe, 'showWaterEffect', false)
  const { bloom } = ctx.scene.postProcessStages
  ctx.set(bloom, 'enabled', true)
  ctx.set(bloom.uniforms, 'contrast', 90)
  ctx.set(bloom.uniforms, 'brightness', -0.28)
  ctx.set(bloom.uniforms, 'sigma', 2.4)
}

/** 纽约上午的斜射阳光和阴影，建筑才有明暗面。 */
export function useCityLight(ctx: FeatureContext): void {
  const { viewer } = ctx
  ctx.set(viewer.clock, 'currentTime', JulianDate.fromIso8601('2026-06-21T15:00:00Z'))
  ctx.set(viewer, 'shadows', true)
  ctx.set(viewer.shadowMap, 'maximumDistance', 3500)
  ctx.set(viewer.shadowMap, 'size', 4096)
  ctx.set(viewer.shadowMap, 'softShadows', true)
  ctx.set(viewer.shadowMap, 'darkness', 0.6)
  // 引擎默认的偏移太小，墙面会出现条纹状的自阴影。
  const bias = (viewer.shadowMap as any)._primitiveBias
  ctx.set(bias, 'depthBias', 0.0004)
  ctx.set(bias, 'normalOffsetScale', 0.6)
}
