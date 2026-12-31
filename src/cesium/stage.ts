import 'cesium/Build/Cesium/Widgets/widgets.css'
import { Cartesian3, EasingFunction, Math as CesiumMath, Matrix4 } from 'cesium'
import { FeatureRunner } from '@/core/FeatureRunner'
import { loadSetup } from '@/core/registry'
import type { Reading, Stage } from '@/core/types'
import { pixelRatio, presets } from '@/lib/quality'
import { formatHeight } from '@/lib/format'
import { FeatureContext } from './engine/FeatureContext'
import { createGlobe, sceneCensus } from './engine/viewer'
import type { FeatureMeta } from './types'

export async function createStage(
  container: HTMLElement, credits: HTMLElement, onReport: (readings: Reading[]) => void, onNotice: (text: string) => void,
) {
  const { viewer, terrainReady } = createGlobe(container, credits)
  // 在共享画布可用之前确定地形提供器，避免首次进入时从椭球切到真实地形。
  viewer.useDefaultRenderLoop = false
  await terrainReady.catch((error) => {
    onNotice(`全球地形未加载，请检查 VITE_CESIUM_ION_TOKEN。${error instanceof Error ? error.message : String(error)}`)
  })
  const runner = new FeatureRunner((id) => new FeatureContext(viewer, id, onReport))
  let frames = 0
  viewer.scene.postRender.addEventListener(() => { frames++ })

  const flyHome = (feature: FeatureMeta, duration: number) => {
    const { lng, lat, height, heading, pitch } = feature.view
    viewer.camera.flyTo({
      destination: Cartesian3.fromDegrees(lng, lat, height),
      orientation: { heading: CesiumMath.toRadians(heading), pitch: CesiumMath.toRadians(pitch), roll: 0 },
      duration, easingFunction: EasingFunction.CUBIC_IN_OUT,
    })
  }
  const stage = {
    viewer,
    async start(feature: FeatureMeta, params, flyDuration) {
      const handle = await runner.start(feature.id, () => loadSetup<FeatureContext>(feature.id), params)
      if (handle) flyHome(feature, flyDuration)
      return handle
    },
    stop() {
      runner.stop()
      viewer.trackedEntity = undefined
      viewer.camera.cancelFlight()
      viewer.camera.lookAtTransform(Matrix4.IDENTITY)
    },
    setQuality(quality) {
      const { msaa, terrainError } = presets[quality]
      viewer.resolutionScale = pixelRatio(quality, window.devicePixelRatio) / window.devicePixelRatio
      viewer.scene.msaaSamples = msaa
      viewer.scene.globe.maximumScreenSpaceError = terrainError
    },
    setVisible(visible) {
      container.style.visibility = credits.style.visibility = visible ? 'visible' : 'hidden'
      viewer.useDefaultRenderLoop = visible
    },
    flyHome,
    describe() {
      const { longitude, latitude, height } = viewer.camera.positionCartographic
      return `${CesiumMath.toDegrees(longitude).toFixed(4)}°, ${CesiumMath.toDegrees(latitude).toFixed(4)}°　视高 ${formatHeight(height)}`
    },
    frames: () => frames,
    census: () => sceneCensus(viewer),
  } satisfies Stage & { viewer: typeof viewer }
  return stage
}
