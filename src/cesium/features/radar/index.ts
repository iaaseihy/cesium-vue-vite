import { Cartesian3 } from 'cesium'
import { addVolume } from '@/cesium/lib/volume'
import type { FeatureSetup } from '@/cesium/types'
import { demoRadarTile, encodeRadarTile, MAX_DBZ, TOP_KM } from '@/lib/radar'

const ramp = /* glsl */ `
vec3 ramp(float v) {
  float dbz = v * ${MAX_DBZ.toFixed(1)};
  vec3 rgb = mix(vec3(0.09, 0.27, 1.0), vec3(0.0, 0.89, 1.0), smoothstep(5., 20., dbz));
  rgb = mix(rgb, vec3(0.06, 0.98, 0.31), smoothstep(20., 29., dbz));
  rgb = mix(rgb, vec3(1., 0.94, 0.04), smoothstep(33., 40., dbz));
  rgb = mix(rgb, vec3(1., 0.09, 0.05), smoothstep(42., 49., dbz));
  return mix(rgb, vec3(0.94, 0.23, 1.), smoothstep(54., 63., dbz));
}`

const setup: FeatureSetup = (ctx, params) => {
  const field = encodeRadarTile(demoRadarTile())
  ctx.set(ctx.viewer.imageryLayers.get(0), 'brightness', 0.54)
  addVolume(ctx, params, {
    field, ramp,
    center: Cartesian3.fromDegrees(104.1, 30.68, TOP_KM * 500),
    extent: new Cartesian3(field.width * 600, field.height * 600, TOP_KM * 1000),
    threshold: () => params.threshold / MAX_DBZ,
    top: () => params.top / TOP_KM,
  })
  ctx.report([{ label: '水平分辨率', value: '600 m' }, { label: '垂直分辨率', value: '250 m' }])
}
export default setup
