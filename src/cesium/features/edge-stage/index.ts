import {
  Cesium3DTileFeature, Cesium3DTileStyle, Color, PostProcessStage, ScreenSpaceEventType, createOsmBuildingsAsync,
} from 'cesium'
import type { FeatureSetup } from '@/cesium/types'

const fragmentShader = /* glsl */ `
uniform sampler2D colorTexture;
uniform sampler2D depthTexture;
uniform vec4 u_color;
uniform float u_width;
uniform float u_fill;
in vec2 v_textureCoordinates;
float distanceAt(vec2 uv) {
  float depth = czm_unpackDepth(texture(depthTexture, uv));
  vec4 eye = czm_windowToEyeCoordinates(uv * czm_viewport.zw, depth);
  return -eye.z / eye.w;
}
void main() {
  vec2 uv = v_textureCoordinates;
  vec2 px = u_width / czm_viewport.zw;
  vec4 base = texture(colorTexture, uv);
  float edge = 0.0;
  #ifdef CZM_SELECTED_FEATURE
    bool inside = czm_selected();
    if (inside) base.rgb = mix(base.rgb, u_color.rgb, u_fill);
  #else
    float center = distanceAt(uv);
  #endif
  for (int i = 0; i < 8; i++) {
    float angle = float(i) * czm_piOverFour;
    vec2 offset = px * vec2(cos(angle), sin(angle));
    #ifdef CZM_SELECTED_FEATURE
      if (inside != czm_selected(offset)) edge = 1.0;
    #else
      float diff = abs(distanceAt(uv + offset) - center);
      edge = max(edge, smoothstep(0.014, 0.04, diff / max(1.0, center)));
    #endif
  }
  out_FragColor = vec4(mix(base.rgb, u_color.rgb, edge), base.a);
}`

const setup: FeatureSetup = async (ctx, params) => {
  const buildings = await ctx.addTileset(createOsmBuildingsAsync())
  buildings.style = new Cesium3DTileStyle({ color: "color('#29455e')" })
  ctx.set(ctx.viewer.imageryLayers.get(0), 'brightness', 0.3)
  const stage = ctx.addPostProcess(new PostProcessStage({ fragmentShader, uniforms: {
    u_color: Color.fromCssColorString(params.color), u_width: () => params.width, u_fill: () => params.fill,
  } }))
  stage.enabled = params.enabled
  let selected: Cesium3DTileFeature | undefined
  const clear = () => {
    selected = undefined
    Object.assign(stage, { selected: undefined })
    ctx.report([{ label: '显示范围', value: '整个街区' }])
  }
  clear()
  ctx.onInput(ScreenSpaceEventType.LEFT_CLICK, ({ position }) => {
    const feature = ctx.scene.pick(position)
    if (!(feature instanceof Cesium3DTileFeature)) return clear()
    selected = feature
    stage.selected = [feature]
    const name = feature.getProperty('name') || `建筑 ${feature.getProperty('elementId') ?? feature.featureId}`
    const height = Number(feature.getProperty('cesium#estimatedHeight'))
    ctx.report([{ label: '选中建筑', value: name },
      { label: '估计高度', value: Number.isFinite(height) ? `${height.toFixed(1)} m` : '暂无数据' }])
  })
  ctx.listen(buildings.tileUnload, tile => { if (selected && 'content' in selected && tile.content === selected.content) clear() })
  return { onParam(key) {
    if (key === 'enabled') stage.enabled = params.enabled
    if (key === 'color') stage.uniforms.u_color = Color.fromCssColorString(params.color)
  }, actions: { clear } }
}
export default setup
