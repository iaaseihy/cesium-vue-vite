import { MathUtils, Vector3, WebGLRenderer } from 'three'
import { pixelRatio } from '@/lib/quality'
import { FeatureRunner } from '@/core/FeatureRunner'
import { loadSetup } from '@/core/registry'
import type { Reading, Stage } from '@/core/types'
import { ThreeContext } from './engine/ThreeContext'
import type { FeatureMeta } from './types'

export function createStage(container: HTMLElement, onReport: (readings: Reading[]) => void) {
  /** 全应用唯一的 WebGLRenderer。功能模块不得自行创建。 */
  const renderer = new WebGLRenderer({ antialias: true })
  renderer.setClearColor('#0b0d10')
  container.append(renderer.domElement)

  let current: ThreeContext | undefined
  let flight: ((delta: number) => void) | undefined
  let previous = 0
  let frames = 0
  const runner = new FeatureRunner((id) => (current = new ThreeContext(renderer, id, onReport)))

  const resize = () => {
    const { clientWidth: width, clientHeight: height } = container
    renderer.setSize(width, height)
    if (!current) return
    current.camera.aspect = width / height
    current.camera.updateProjectionMatrix()
  }
  new ResizeObserver(resize).observe(container)

  const render = (now: number) => {
    const delta = Math.min((now - previous) / 1000, 0.1)
    previous = now
    if (!current) return
    flight?.(delta)
    current.tick(delta)
    renderer.render(current.scene, current.camera)
    frames++
  }

  const flyHome = (feature: FeatureMeta, duration: number) => {
    const { camera, controls } = current!
    const position = new Vector3(...feature.view.position), target = new Vector3(...feature.view.target)
    if (!duration) {
      camera.position.copy(position)
      controls.target.copy(target)
      return
    }
    const from = camera.position.clone(), look = controls.target.clone()
    let time = 0
    flight = (delta) => {
      time += delta / duration
      const t = MathUtils.smoothstep(time, 0, 1)
      camera.position.lerpVectors(from, position, t)
      controls.target.lerpVectors(look, target, t)
      if (time >= 1) flight = undefined
    }
    controls.addEventListener('start', () => { flight = undefined })
  }

  const stage = {
    renderer,
    async start(feature: FeatureMeta, params) {
      const starting = runner.start(feature.id, () => loadSetup<ThreeContext>(feature.id), params)
      current!.camera.fov = feature.view.fov ?? 50
      flyHome(feature, 0)
      resize()
      return starting
    },
    stop() {
      runner.stop()
      current = flight = undefined
      renderer.clear()
    },
    setQuality(quality) {
      renderer.setPixelRatio(pixelRatio(quality, window.devicePixelRatio))
    },
    setVisible(visible) {
      container.style.visibility = visible ? 'visible' : 'hidden'
      renderer.setAnimationLoop(visible ? render : null)
    },
    flyHome,
    describe: () => (current ? `镜头 ${current.camera.position.toArray().map((value) => value.toFixed(1)).join(', ')}` : ''),
    frames: () => frames,
    census: () => ({
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
      canvases: container.childElementCount,
      toneMapping: renderer.toneMapping,
      toneMappingExposure: renderer.toneMappingExposure,
      shadowMap: renderer.shadowMap.enabled,
      autoClear: renderer.autoClear,
      clipping: renderer.localClippingEnabled,
    }),
  } satisfies Stage & { renderer: WebGLRenderer }
  return stage
}
