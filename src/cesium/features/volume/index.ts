import { Cartesian3 } from 'cesium'
import { addVolume } from '@/cesium/lib/volume'
import type { FeatureSetup } from '@/cesium/types'
import { createDemoField } from './field'

const ramp = /* glsl */ `
vec3 ramp(float v) {
  vec3 low = mix(vec3(0.10, 0.28, 0.62), vec3(0.13, 0.66, 0.66), smoothstep(0.0, 0.4, v));
  vec3 high = mix(vec3(0.98, 0.80, 0.30), vec3(0.86, 0.20, 0.16), smoothstep(0.65, 1.0, v));
  return mix(low, high, smoothstep(0.35, 0.65, v));
}`

const setup: FeatureSetup = (ctx, params) => {
  const center = Cartesian3.fromDegrees(103.62, 30.99, 2600)
  const extent = new Cartesian3(9000, 9000, 3600)
  addVolume(ctx, params, {
    field: createDemoField(), center, extent, ramp, threshold: () => params.threshold, top: () => params.top,
  })
  ctx.addEntity({ position: center, box: { dimensions: extent, fill: false, outline: true } })
}
export default setup
