import type { Quality } from '@/lib/quality'

export type ParamValue = number | string | boolean

export type ParamSpec =
  | { type: 'text'; label: string; default: string; placeholder?: string }
  | { type: 'range'; label: string; min: number; max: number; step: number; default: number; unit?: string }
  | { type: 'color'; label: string; default: string }
  | { type: 'toggle'; label: string; default: boolean }
  | { type: 'select'; label: string; options: { label: string; value: string }[]; default: string }

export type BlockId = 'cesium' | 'three' | 'pages'

export interface BaseMeta {
  /** 与目录名、路由参数一致，kebab-case，三块之间也不能重名。 */
  id: string
  title: string
  subtitle?: string
  category: string
  /** 一句话说明用户能看到什么，不写实现方式。 */
  summary: string
  params?: Record<string, ParamSpec>
  actions?: { id: string; label: string; primary?: boolean }[]
}

export interface Reading { label: string; value: string }

export interface FeatureHandle {
  onQuality?(quality: Quality): void
  /** 参数对象已先被更新；只有需要额外动作（重建几何、改 uniform）时才实现。 */
  onParam?(key: string, value: ParamValue): void
  actions?: Record<string, () => void | Promise<void>>
}

export type Setup<C> = (ctx: C, params: Record<string, any>) => FeatureHandle | void | Promise<FeatureHandle | void>

/** 一块画布。同一时刻只有一个 Stage 可见并渲染。 */
export interface Stage {
  start(feature: BaseMeta, params: Record<string, ParamValue>, flyDuration: number): Promise<FeatureHandle | undefined>
  stop(): void
  setQuality(quality: Quality): void
  setVisible(visible: boolean): void
  flyHome(feature: BaseMeta, duration: number): void
  /** 状态栏文字，例如镜头位置。 */
  describe(): string
  /** 累计渲染帧数，用于计算帧率。 */
  frames(): number
  /** 资源快照，用于断言退出功能后恢复原样。 */
  census(): Record<string, unknown>
}
