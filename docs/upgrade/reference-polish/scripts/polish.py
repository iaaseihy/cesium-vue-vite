import os

os.chdir('/workspace/project/cesium-vue-vite')
C = 'src/cesium/features/'


def edit(path, pairs):
    s = open(path, encoding='utf8').read()
    for a, b in pairs:
        assert s.count(a) == 1, (path, s.count(a), a[:80])
        s = s.replace(a, b)
    open(path, 'w', encoding='utf8').write(s)


open('src/cesium/lib/looks.ts', 'w', encoding='utf8').write('''import { JulianDate } from 'cesium'
import type { FeatureContext } from '@/cesium/engine/FeatureContext'

/** 压暗底图并打开泛光，让发光的线和面成为主角。退出功能时自动恢复。 */
export function useNightLook(ctx: FeatureContext, brightness = 0.42): void {
  const base = ctx.viewer.imageryLayers.get(0)
  ctx.set(base, 'brightness', brightness)
  ctx.set(base, 'saturation', 0.45)
  const { bloom } = ctx.scene.postProcessStages
  ctx.set(bloom, 'enabled', true)
  ctx.set(bloom.uniforms, 'contrast', 90)
  ctx.set(bloom.uniforms, 'brightness', -0.28)
  ctx.set(bloom.uniforms, 'sigma', 2.4)
}

/** 纽约上午的斜射阳光和阴影，建筑才有明暗面。 */
export function useCityLight(ctx: FeatureContext): void {
  const { viewer } = ctx
  ctx.set(viewer.clock, 'currentTime', JulianDate.fromIso8601('2026-06-21T13:20:00Z'))
  ctx.set(viewer, 'shadows', true)
  ctx.set(viewer.shadowMap, 'maximumDistance', 5000)
  ctx.set(viewer.shadowMap, 'softShadows', true)
  ctx.set(viewer.shadowMap, 'darkness', 0.45)
}
''')

for name in ('clip', 'flatten'):
    edit(f'{C}{name}/index.ts', [
        ("import type { FeatureSetup } from '@/cesium/types'\n", "import { useCityLight } from '@/cesium/lib/looks'\nimport type { FeatureSetup } from '@/cesium/types'\n"),
        ('  const tileset = await ctx.addTileset(createOsmBuildingsAsync())\n',
         "  useCityLight(ctx)\n  const tileset = await ctx.addTileset(createOsmBuildingsAsync())\n  tileset.style = new Cesium3DTileStyle({ color: \"color('#e9e4da')\" })\n"),
    ])
edit(C + 'clip/index.ts', [('  Cartesian3, Cartographic, ClippingPolygon,', '  Cartesian3, Cartographic, Cesium3DTileStyle, ClippingPolygon,')])
edit(C + 'flatten/index.ts', [("import { Cartesian3, createOsmBuildingsAsync }", "import { Cartesian3, Cesium3DTileStyle, createOsmBuildingsAsync }")])

for name in ('arc-lines', 'light-wall', 'ripple'):
    s = open(f'{C}{name}/index.ts', encoding='utf8').read()
    s = s.replace("import type { FeatureSetup } from '@/cesium/types'\n", "import { useNightLook } from '@/cesium/lib/looks'\nimport type { FeatureSetup } from '@/cesium/types'\n", 1)
    for head in ('const setup: FeatureSetup = (ctx, params) => {\n', 'const setup: FeatureSetup = async (ctx, params) => {\n'):
        s = s.replace(head, head + '  useNightLook(ctx)\n')
    assert s.count('useNightLook(ctx)') == 1, name
    open(f'{C}{name}/index.ts', 'w', encoding='utf8').write(s)

edit('src/cesium/lib/animatedMaterial.ts', [
    ('''  float glow = pow(head, 6.0);
  material.emission = u_color.rgb * (0.7 + glow * 0.9);
  material.alpha = u_color.a * (0.4 + glow * 0.6);''', '''  float glow = pow(head, 7.0);
  float across = abs(materialInput.st.t - 0.5) * 2.0;
  float core = 1.0 - smoothstep(0.10, 0.45, across);
  float halo = pow(1.0 - across, 2.5);
  material.emission = mix(u_color.rgb, vec3(1.0), core * glow * 0.75) * (0.75 + glow);
  material.alpha = u_color.a * clamp(core * (0.22 + glow) + halo * (0.10 + glow * 0.55), 0.0, 1.0);'''),
    ('''  float band = smoothstep(0.82, 1.0, fract(t * 2.0 - u_time));
  material.emission = u_color.rgb * (0.7 + band * 0.6);
  material.alpha = u_color.a * clamp(pow(1.0 - t, 1.6) + band * 0.45 * (1.0 - t), 0.0, 1.0);''', '''  float band = pow(fract(t * 1.5 - u_time), 9.0);
  float foot = exp(-t * 16.0);
  material.emission = mix(u_color.rgb, vec3(1.0), foot * 0.6) * (0.8 + band * 0.5 + foot * 0.5);
  material.alpha = u_color.a * clamp(pow(1.0 - t, 2.2) * 0.62 + band * 0.4 * (1.0 - t) + foot, 0.0, 1.0);'''),
    ('''  float wave = pow(fract(r * 3.0 - u_time), 5.0);
  material.emission = u_color.rgb;
  material.alpha = r > 1.0 ? 0.0 : u_color.a * wave * (1.0 - r);''', '''  float wave = fract(r * 3.0 - u_time);
  float crest = smoothstep(0.93, 0.985, wave) * (1.0 - smoothstep(0.985, 1.0, wave));
  float fade = 1.0 - smoothstep(0.55, 1.0, r);
  float center = 1.0 - smoothstep(0.012, 0.022, r);
  material.emission = mix(u_color.rgb, vec3(1.0), crest * 0.45 + center);
  material.alpha = r > 1.0 ? 0.0 : u_color.a * clamp((pow(wave, 5.0) * 0.42 + crest) * fade + center, 0.0, 1.0);'''),
])
s = open(C + 'arc-lines/index.ts', encoding='utf8').read()
assert s.count('width: 4,') == 1
open(C + 'arc-lines/index.ts', 'w', encoding='utf8').write(s.replace('width: 4,', 'width: 12,'))

edit(C + 'terrain-analysis/index.ts', [
    ("[[0, '#2f6b4f'], [0.17, '#a9b665'], [0.33, '#e0a458'], [0.5, '#c8553d'], [1, '#5c1a1b']]",
     "[[0, '#1f4a5c'], [0.12, '#3f8f86'], [0.25, '#c9cf8a'], [0.38, '#ec9a4c'], [0.55, '#cf4a3a'], [1, '#6a1833']]"),
    ("Color.fromCssColorString('#1c1206'), spacing: params.spacing, width: 1.2", "Color.fromCssColorString('#fff6e0').withAlpha(0.55), spacing: params.spacing, width: 1"),
    ("alpha: 'max(0.72, contour.alpha)'", "alpha: 'max(0.62, contour.alpha)'"),
    ("  const previous = globe.material\n", "  // 斜射光照出山体起伏，颜色才不会糊成一片。\n  ctx.set(globe, 'enableLighting', true)\n  ctx.set(ctx.viewer.clock, 'currentTime', beijingTime(8.5))\n  const previous = globe.material\n"),
    ("import type { FeatureSetup } from '@/cesium/types'\n", "import { beijingTime } from '@/cesium/lib/beijingTime'\nimport type { FeatureSetup } from '@/cesium/types'\n"),
])
edit(C + 'cluster/index.ts', [
    ("fromCssColorString('#ffd166')", "fromCssColorString('#ff7a45')"),
    ("fromCssColorString('#0d1719')", "fromCssColorString('#ffffff')"),
    ("const setup: FeatureSetup = async (ctx, params) => {\n", "const setup: FeatureSetup = async (ctx, params) => {\n  const base = ctx.viewer.imageryLayers.get(0)\n  ctx.set(base, 'brightness', 0.62)\n  ctx.set(base, 'saturation', 0.5)\n"),
])
edit(C + 'terrain-cut/index.ts', [("fromCssColorString('#ffd166')", "fromCssColorString('#ff7a45')")])
edit('src/three/stage.ts', [("setClearColor('#0d1719')", "setClearColor('#0b0d10')")])

# 当前功能始终滚动到可见处。
edit('src/ui/FeatureList.vue', [
    ("import { computed, onMounted, onUnmounted, ref, watch } from 'vue'", "import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'"),
    ("watch(active, (feature) => { if (feature) block.value = feature.block })",
     "watch(active, async (feature) => {\n  if (!feature) return\n  block.value = feature.block\n  await nextTick()\n  list.value?.querySelector('.on')?.scrollIntoView({ block: 'nearest' })\n})"),
    ("const search = ref<HTMLInputElement>()\n", "const search = ref<HTMLInputElement>()\nconst list = ref<HTMLElement>()\n"),
    ('<div class="scroll">', '<div ref="list" class="scroll">'),
])
