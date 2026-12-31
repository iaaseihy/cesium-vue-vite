import { reactive, ref, shallowRef, type Component } from 'vue'
import { qualityOf, type Quality } from '@/lib/quality'
import { features, findFeature, loadPage, type Feature } from '@/core/registry'
import type { FeatureHandle, ParamValue, Reading, Stage } from '@/core/types'

type Status = 'idle' | 'loading' | 'ready' | 'error'
type StageId = 'cesium' | 'three'

// 引擎对象必须用 shallowRef 或普通变量：深层代理会拖慢每帧渲染并破坏引擎内部的 === 判断。
const active = shallowRef<Feature>()
const page = shallowRef<Component>()
const quality = ref<Quality>('medium')
const stage = shallowRef<Stage>()
const readings = shallowRef<Reading[]>([])
const params = reactive<Record<string, ParamValue>>({})
const status = ref<Status>('idle')
const message = ref('')
/** 正在执行的操作 id；圈选这类操作会持续到用户完成或取消。 */
const running = ref('')
/** 与具体功能无关的提示，例如地形没有加载。 */
const notice = ref('')

const stages: Partial<Record<StageId, Promise<Stage>>> = {}
let hosts: Record<StageId | 'credits', HTMLElement>
let handle: FeatureHandle | undefined
/** 每次切换加一，异步加载回来后用它判断自己是否已过期。 */
let visit = 0

const describe = (error: unknown) => (error instanceof Error ? error.message : String(error))
const report = (value: Reading[]) => { readings.value = value }

/** 画布首次用到时才创建，只看 Three.js 时不会加载 Cesium。 */
function getStage(id: StageId): Promise<Stage> {
  if (stages[id]) return stages[id]
  const loading = id === 'cesium'
    ? import('@/cesium/stage').then((module) => module.createStage(hosts.cesium, hosts.credits, report, (text) => { notice.value = text }))
    : import('@/three/stage').then((module) => module.createStage(hosts.three, report))
  return stages[id] = loading.catch((error) => {
    delete stages[id]
    throw error
  })
}

async function show(id: StageId | undefined): Promise<Stage | undefined> {
  const current = visit
  const next = id && await getStage(id)
  if (current !== visit) return undefined
  if (stage.value !== next) {
    stage.value?.setVisible(false)
    next?.setQuality(quality.value)
    next?.setVisible(true)
    stage.value = next
  }
  return next
}

function mount(elements: typeof hosts): void {
  hosts = elements
  Object.assign(window, { __lab: { features, stage, getStage, open, close, runAction, setParam, active, status, message } })
}

async function open(id: string, flyDuration = 1.6): Promise<void> {
  close()
  const current = visit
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
    if (feature.block === 'pages') {
      await show(undefined)
      const component = await loadPage(id)
      if (current !== visit) return
      page.value = component
    } else {
      params.quality = quality.value
      const started = await (await show(feature.block))?.start(feature, params, flyDuration)
      if (!started || current !== visit) return
      handle = started
    }
    status.value = 'ready'
  } catch (error) {
    if (current !== visit) return
    console.error(error)
    status.value = 'error'
    message.value = describe(error)
  }
}

function close(): void {
  visit++
  stage.value?.stop()
  handle = undefined
  active.value = undefined
  page.value = undefined
  readings.value = []
  message.value = ''
  running.value = ''
  status.value = 'idle'
  for (const key of Object.keys(params)) delete params[key]
}

/** 首页：只有地球。 */
async function home(): Promise<void> {
  close()
  try { await show('cesium') }
  catch (error) { notice.value = `地球没有加载成功。${describe(error)}` }
}

function flyHome(): void {
  if (active.value) stage.value?.flyHome(active.value, 1.2)
}

function setParam(key: string, value: ParamValue): void {
  if (key === 'quality') {
    const next = qualityOf(value)
    if (next === quality.value) return
    quality.value = next
    params.quality = next
    stage.value?.setQuality(next)
    handle?.onQuality?.(next)
    return
  }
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
  return { active, page, quality, stage, readings, params, status, message, running, notice, mount, open, close, home, flyHome, setParam, runAction }
}
