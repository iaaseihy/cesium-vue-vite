import {
  ArcGisMapServerImageryProvider, ImageryLayer, Ion, JulianDate, Viewer, createWorldTerrainAsync,
} from 'cesium'
import { smoothShoreline } from '@/lib/shoreline'

/** 比这更粗的层级一格水面范围不到一个屏幕像素，看不出台阶。 */
const SHORELINE_LEVEL = 10

async function createTerrain() {
  const provider = await createWorldTerrainAsync({ requestVertexNormals: true, requestWaterMask: true })
  const request = provider.requestTileGeometry.bind(provider)
  provider.requestTileGeometry = (x, y, level, ...rest) => {
    const loading = request(x, y, level, ...rest)
    if (level < SHORELINE_LEVEL) return loading
    return loading?.then((data) => {
      const { waterMask } = data as { waterMask?: unknown }
      if (waterMask instanceof Uint8Array) smoothShoreline(waterMask)
      return data
    })
  }
  return provider
}

/** 全应用唯一的 new Viewer。功能模块不得自行创建。 */
export function createGlobe(container: HTMLElement, creditContainer: HTMLElement): { viewer: Viewer; terrainReady: Promise<void> } {
  const token = import.meta.env.VITE_CESIUM_ION_TOKEN?.trim()
  // 仅本机预览允许保留 Cesium SDK 自带的评估配置。
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
  if (token || !local) Ion.defaultAccessToken = token ?? ''
  const baseLayer = ImageryLayer.fromProviderAsync(
    ArcGisMapServerImageryProvider.fromUrl('https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer'))
  // 原始影像的海底蓝色过艳，会盖过叠加在上面的内容。
  baseLayer.saturation = 0.82
  baseLayer.contrast = 1.06
  const viewer = new Viewer(container, {
    creditContainer,
    baseLayer,
    useBrowserRecommendedResolution: false,
    msaaSamples: 1,
    animation: false, timeline: false, baseLayerPicker: false, geocoder: false, homeButton: false,
    sceneModePicker: false, navigationHelpButton: false, fullscreenButton: false, infoBox: false,
    selectionIndicator: false, shouldAnimate: false,
  })
  viewer.clock.currentTime = JulianDate.fromIso8601('2026-06-21T03:30:00Z')
  viewer.scene.globe.depthTestAgainstTerrain = true
  viewer.scene.postProcessStages.fxaa.enabled = true
  const terrainReady = createTerrain().then((provider) => { viewer.terrainProvider = provider })
  return { viewer, terrainReady }
}

/** 场景资源快照，用于断言"进入再退出功能后场景恢复原样"。逐字段用 === 比较。 */
export function sceneCensus(viewer: Viewer): Record<string, unknown> {
  const { scene } = viewer
  const base = viewer.imageryLayers.get(0)
  return {
    entities: viewer.entities.values.length,
    dataSources: viewer.dataSources.length,
    primitives: scene.primitives.length,
    groundPrimitives: scene.groundPrimitives.length,
    postProcessStages: scene.postProcessStages.length,
    imageryLayers: viewer.imageryLayers.length,
    preRender: scene.preRender.numberOfListeners,
    preUpdate: scene.preUpdate.numberOfListeners,
    postRender: scene.postRender.numberOfListeners,
    postUpdate: scene.postUpdate.numberOfListeners,
    clockTick: viewer.clock.onTick.numberOfListeners,
    cameraMoveEnd: viewer.camera.moveEnd.numberOfListeners,
    cameraChanged: viewer.camera.changed.numberOfListeners,
    morphComplete: scene.morphComplete.numberOfListeners,
    terrainProvider: viewer.terrainProvider,
    globeMaterial: scene.globe.material,
    globeClipping: scene.globe.clippingPolygons,
    depthTest: scene.globe.depthTestAgainstTerrain,
    lighting: scene.globe.enableLighting,
    waterEffect: scene.globe.showWaterEffect,
    fog: scene.fog.enabled,
    skyAtmosphere: scene.skyAtmosphere?.show,
    shadows: viewer.shadows,
    bloom: scene.postProcessStages.bloom.enabled,
    light: scene.light,
    splitPosition: scene.splitPosition,
    cameraInput: scene.screenSpaceCameraController.enableInputs,
    cameraPercentageChanged: viewer.camera.percentageChanged,
    clockTime: viewer.clock.currentTime.toString(),
    clockAnimate: viewer.clock.shouldAnimate,
    clockMultiplier: viewer.clock.multiplier,
    baseLayer: base && [base.show, base.brightness, base.contrast, base.hue, base.saturation, base.gamma].join(),
  }
}
