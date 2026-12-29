import { reactive, ref, shallowRef } from 'vue'
import { Cartesian3, Math as CesiumMath, type Viewer } from 'cesium'
import { FeatureRunner } from '@/engine/FeatureRunner'
import { findFeature, loadSetup } from '@/engine/registry'
import { createGlobe, sceneCensus } from '@/engine/viewer'
import type { FeatureHandle, FeatureMeta, ParamValue, Reading } from '@/engine/types'

type Status = 'idle' | 'loading' | 'ready' | 'error'

// Viewer 与功能句柄必须用 shallowRef 或普通变量：深层代理会拖慢每帧渲染并破坏引擎内部的 === 判断。
const viewer = shallowRef<Viewer>()
const active = shallowRef<FeatureMeta>()
const readings = shallowRef<Reading[]>([])
const params = reactive<Record<string, ParamValue>>({})
const status = ref<Status>('idle')
const message = ref('')
/** 正在执行的操作 id；圈选这类操作会持续到用户完成或取消。 */
const running = ref('')
const terrainMessage = ref('')

let runner: FeatureRunner
let terrainReady: Promise<void>
let handle: FeatureHandle | undefined

function describe(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function mount(container: HTMLElement, credits: HTMLElement): void {
  const globe = createGlobe(container, credits)
  viewer.value = globe.viewer
  runner = new FeatureRunner(globe.viewer, (value) => { readings.value = value })
  terrainReady = globe.terrainReady.catch((error) => {
    terrainMessage.value = `全球地形未加载，请检查 VITE_CESIUM_ION_TOKEN。${describe(error)}`
  })
  Object.assign(window, { __lab: { viewer: globe.viewer, open, close, runAction, setParam, active, status, message, census: () => sceneCensus(globe.viewer) } })
}

function flyHome(feature: FeatureMeta, duration: number): void {
  const { lng, lat, height, heading, pitch } = feature.view
  viewer.value!.camera.flyTo({
    destination: Cartesian3.fromDegrees(lng, lat, height),
    orientation: { heading: CesiumMath.toRadians(heading), pitch: CesiumMath.toRadians(pitch), roll: 0 },
    duration,
  })
}

async function open(id: string, flyDuration = 1.6): Promise<void> {
  close()
  const feature = findFeature(id)
  if (!feature) {
    status.value = 'error'
    message.value = `没有名为 ${id} 的功能`
    return
  }
  active.value = feature
  status.value = 'loading'
  for (const [key, spec] of Object.entries(feature.params ?? {})) params[key] = spec.default
  try {
    const started = await runner.start(id, async () => {
      await terrainReady
      return loadSetup(id)
    }, params)
    if (!started) return
    handle = started
    flyHome(feature, flyDuration)
    status.value = 'ready'
  } catch (error) {
    console.error(error)
    status.value = 'error'
    message.value = describe(error)
  }
}

function close(): void {
  runner.stop()
  handle = undefined
  active.value = undefined
  readings.value = []
  message.value = ''
  running.value = ''
  status.value = 'idle'
  for (const key of Object.keys(params)) delete params[key]
}

function setParam(key: string, value: ParamValue): void {
  params[key] = value
  handle?.onParam?.(key, value)
}

async function runAction(id: string): Promise<void> {
  if (running.value) return
  const owner = handle
  running.value = id
  message.value = ''
  try {
    await owner?.actions?.[id]?.()
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return
    console.error(error)
    message.value = describe(error)
  } finally {
    if (handle === owner) running.value = ''
  }
}

export function useLab() {
  return { viewer, active, readings, params, status, message, running, terrainMessage, mount, open, close, flyHome, setParam, runAction }
}
