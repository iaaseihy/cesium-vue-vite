import { Cartesian3, Color, Material } from 'cesium'
import type { FeatureSetup } from '@/cesium/types'

/** 波矢为整数向量时，波场以 PERIOD 米为周期，相机坐标可先在双精度下取模再送入 GPU。 */
const PERIOD = 4096

const SOURCE = /* glsl */ `
uniform vec3 cameraTile;
uniform float time;
uniform float waveHeight;
uniform vec4 deepColor;
uniform vec4 shallowColor;
uniform float opacity;

vec3 waveGradient(vec3 p, vec3 n, float amplitude) {
  vec3 k = n * (czm_twoPi / ${PERIOD.toFixed(1)});
  float omega = sqrt(9.81 * length(k));
  return k * amplitude * cos(dot(k, p) - omega * time);
}

czm_material czm_getMaterial(czm_materialInput materialInput) {
  czm_material material = czm_getDefaultMaterial(materialInput);
  float water = smoothstep(0.35, 0.65, materialInput.waterMask);
  if (water <= 0.0) {
    material.alpha = 0.0;
    return material;
  }
  vec3 viewEC = normalize(materialInput.positionToEyeEC);
  float dist = length(materialInput.positionToEyeEC);
  vec3 p = cameraTile - czm_inverseViewRotation * materialInput.positionToEyeEC;

  vec3 swell = waveGradient(p, vec3(23.0, 31.0, -11.0), 1.10) + waveGradient(p, vec3(-37.0, 19.0, 29.0), 0.80)
             + waveGradient(p, vec3(11.0, -47.0, 41.0), 0.55);
  vec3 chop = waveGradient(p, vec3(97.0, -61.0, 83.0), 0.26) + waveGradient(p, vec3(-131.0, 113.0, 59.0), 0.20)
            + waveGradient(p, vec3(173.0, 149.0, -127.0), 0.13);
  vec3 ripple = waveGradient(p, vec3(-311.0, 353.0, 271.0), 0.060) + waveGradient(p, vec3(509.0, -397.0, 449.0), 0.040);
  vec3 gradient = swell * exp(-dist / 60000.0) + chop * exp(-dist / 9000.0) + ripple * exp(-dist / 1800.0);

  // 用椭球法线而非瓦片法线，避免不同层级瓦片之间出现接缝。
  vec3 positionWC = czm_viewerPositionWC - czm_inverseViewRotation * materialInput.positionToEyeEC;
  vec3 upEC = normalize(czm_viewRotation * normalize(positionWC * vec3(1.0, 1.0, 1.0067395)));
  vec3 gradientEC = czm_viewRotation * gradient * waveHeight;
  gradientEC -= upEC * dot(gradientEC, upEC);
  vec3 normalEC = normalize(upEC - gradientEC);

  float fresnel = 0.02 + 0.98 * pow(1.0 - max(dot(normalEC, viewEC), 0.0), 5.0);
  vec3 sunEC = czm_sunDirectionEC;
  float day = smoothstep(-0.1, 0.25, dot(upEC, sunEC));
  vec3 sky = mix(vec3(0.42, 0.60, 0.80), vec3(0.16, 0.34, 0.62), clamp(dot(reflect(-viewEC, normalEC), upEC), 0.0, 1.0));
  vec3 body = mix(deepColor.rgb, shallowColor.rgb, 0.25 + 0.35 * max(dot(normalEC, sunEC), 0.0));
  float far = clamp(dist / 400000.0, 0.0, 1.0);
  float sharpness = mix(420.0, 70.0, far);
  float glint = pow(max(dot(normalEC, normalize(sunEC + viewEC)), 0.0), sharpness) * mix(2.2, 0.32, far);

  vec3 color = mix(body, sky, clamp(fresnel, 0.0, 0.85)) * mix(0.05, 1.0, day) + vec3(1.0, 0.93, 0.80) * glint * day;
  material.diffuse = color;
  material.alpha = water * opacity;
  return material;
}`

const mod = (value: number) => ((value % PERIOD) + PERIOD) % PERIOD

const setup: FeatureSetup = (ctx, params) => {
  const { globe, camera, preRender } = ctx.scene
  const material = new Material({
    translucent: false,
    fabric: {
      uniforms: {
        cameraTile: new Cartesian3(), time: 0, waveHeight: params.waveHeight, opacity: params.opacity,
        deepColor: Color.fromCssColorString(params.deepColor),
        shallowColor: Color.fromCssColorString(params.shallowColor),
      },
      source: SOURCE,
    },
  })
  ctx.onDispose(() => material.destroy())
  ctx.set(globe, 'material', material)
  ctx.set(globe, 'showWaterEffect', false)

  const started = performance.now()
  ctx.listen(preRender, () => {
    const p = camera.positionWC
    Cartesian3.fromElements(mod(p.x), mod(p.y), mod(p.z), material.uniforms.cameraTile)
    material.uniforms.time = ((performance.now() - started) / 1000) * params.speed
  })
  return {
    onParam(key, value) {
      if (key === 'waveHeight' || key === 'opacity') material.uniforms[key] = value
      if (key === 'deepColor' || key === 'shallowColor') material.uniforms[key] = Color.fromCssColorString(value as string)
    },
  }
}

export default setup
