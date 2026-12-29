import os

os.chdir('/workspace/project/cesium-vue-vite')


def edit(path, pairs):
    s = open(path, encoding='utf8').read()
    for a, b in pairs:
        assert s.count(a) == 1, (path, s.count(a), a[:80])
        s = s.replace(a, b)
    open(path, 'w', encoding='utf8').write(s)


edit('src/cesium/engine/viewer.ts', [
    ('''  const viewer = new Viewer(container, {
    creditContainer,
    baseLayer: ImageryLayer.fromProviderAsync(
      ArcGisMapServerImageryProvider.fromUrl('https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer')),
''', '''  const baseLayer = ImageryLayer.fromProviderAsync(
    ArcGisMapServerImageryProvider.fromUrl('https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer'))
  // 原始影像的海底蓝色过艳，会盖过叠加在上面的内容。
  baseLayer.saturation = 0.82
  baseLayer.contrast = 1.06
  const viewer = new Viewer(container, {
    creditContainer,
    baseLayer,
    useBrowserRecommendedResolution: false,
    msaaSamples: 4,
'''),
    ('  viewer.scene.globe.depthTestAgainstTerrain = true\n', '''  // 高分屏按原生像素渲染，但不超过 2 倍，否则像素量成倍增加。
  viewer.resolutionScale = Math.min(1, 2 / window.devicePixelRatio)
  viewer.scene.globe.depthTestAgainstTerrain = true
  viewer.scene.globe.maximumScreenSpaceError = 1.6
  viewer.scene.postProcessStages.fxaa.enabled = true
'''),
])
edit('src/cesium/features/clouds/index.ts', [
    ('  Cartesian2, Cartesian3, Ellipsoid, PostProcessStage,', '  Cartesian2, Cartesian3, Ellipsoid, JulianDate, PostProcessStage,'),
    ('''  const started = performance.now()
''', '''  // 参数是北京时间，换算成世界时。
  const timeAt = (hour: number) => JulianDate.addHours(JulianDate.fromIso8601('2026-06-21T00:00:00Z'), hour - 8, new JulianDate())
  ctx.set(ctx.viewer.clock, 'currentTime', timeAt(params.hour))
  ctx.set(scene.globe, 'enableLighting', true)
  const started = performance.now()
'''),
    ('''    name: 'lab_clouds', stages: [march, composite], inputPreviousStageTexture: false,
  }))
''', '''    name: 'lab_clouds', stages: [march, composite], inputPreviousStageTexture: false,
  }))
  return {
    onParam(key, value) {
      if (key === 'hour') ctx.viewer.clock.currentTime = timeAt(value as number)
    },
  }
'''),
])
edit('src/cesium/features/clouds/meta.ts', [
    ('  params: {\n', "  params: {\n    hour: { type: 'range', label: '北京时间', min: 0, max: 24, step: 0.25, default: 9.5, unit: '时' },\n"),
])
