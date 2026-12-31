import {
  Cartesian2, Cesium3DTileStyle, JulianDate, PostProcessStage, PostProcessStageComposite, PostProcessStageSampleMode,
  createOsmBuildingsAsync,
} from 'cesium'
import type { FeatureSetup } from '@/cesium/types'

const input = /* glsl */ `
  in vec2 v_textureCoordinates;
  uniform sampler2D colorTexture;
`
const extract = input + /* glsl */ `
  uniform float u_threshold;
  void main() {
    vec3 rgb = texture(colorTexture, v_textureCoordinates).rgb;
    float peak = max(max(rgb.r, rgb.g), rgb.b);
    float mask = smoothstep(u_threshold, u_threshold + 0.12, peak);
    out_FragColor = vec4(rgb * mask, 1.0);
  }
`
const gaussian = input + /* glsl */ `
  uniform vec2 u_axis;
  uniform float u_radius;
  void main() {
    vec2 stepUV = u_axis * u_radius / (8.0 * czm_viewport.zw * 2.0);
    vec3 sum = vec3(0.0);
    float total = 0.0;
    for (int i = -8; i <= 8; ++i) {
      float x = float(i);
      float w = exp(-0.045 * x * x);
      sum += w * texture(colorTexture, v_textureCoordinates + stepUV * x).rgb;
      total += w;
    }
    out_FragColor = vec4(sum / total, 1.0);
  }
`
const compose = input + /* glsl */ `
  uniform sampler2D u_halo;
  uniform float u_strength;
  uniform bool u_only;
  void main() {
    vec4 base = texture(colorTexture, v_textureCoordinates);
    vec3 halo = texture(u_halo, v_textureCoordinates).rgb * u_strength;
    vec3 source = u_only ? vec3(0.0) : base.rgb;
    out_FragColor = vec4(source + (1.0 - source) * (1.0 - exp(-halo)), base.a);
  }
`

const setup: FeatureSetup = async (ctx, params) => {
  const tiles = await ctx.addTileset(createOsmBuildingsAsync())
  ctx.set(ctx.viewer.imageryLayers.get(0), 'brightness', 0.21)
  ctx.set(ctx.scene.globe, 'showWaterEffect', false)
  ctx.set(ctx.viewer.clock, 'currentTime', JulianDate.fromIso8601('2026-06-21T15:00:00Z'))
  const height = "Number(${feature['cesium#estimatedHeight']})"
  tiles.style = new Cesium3DTileStyle({ color: { conditions: [
    [`${height} >= 200`, "color('#ffcb70')"], [`${height} >= 105`, "color('#46deff')"], ['true', "color('#213855')"],
  ] } })
  const half = { textureScale: 0.5, sampleMode: PostProcessStageSampleMode.LINEAR }
  const blur = (axis: Cartesian2) => new PostProcessStage({
    ...half, fragmentShader: gaussian, uniforms: { u_axis: axis, u_radius: () => params.radius },
  })
  const glow = new PostProcessStageComposite({ stages: [
    new PostProcessStage({ ...half, fragmentShader: extract, uniforms: { u_threshold: () => params.threshold } }),
    blur(new Cartesian2(1, 0)), blur(new Cartesian2(0, 1)),
  ] })
  const mix = new PostProcessStage({
    fragmentShader: compose, sampleMode: PostProcessStageSampleMode.LINEAR,
    uniforms: { u_halo: glow.name, u_strength: () => params.strength, u_only: () => params.glowOnly },
  })
  // 合成阶段仍需读取原始场景，光晕另从具名分支取样。
  const stage = ctx.addPostProcess(new PostProcessStageComposite({ stages: [glow, mix], inputPreviousStageTexture: false }))
  stage.enabled = params.enabled
  return { onParam(key) { if (key === 'enabled') stage.enabled = params.enabled } }
}
export default setup
