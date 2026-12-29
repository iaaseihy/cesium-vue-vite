import type { FeatureContext } from './FeatureContext'

export type ParamValue = number | string | boolean

export type ParamSpec =
  | { type: 'range'; label: string; min: number; max: number; step: number; default: number; unit?: string }
  | { type: 'color'; label: string; default: string }
  | { type: 'toggle'; label: string; default: boolean }
  | { type: 'select'; label: string; options: { label: string; value: string }[]; default: string }

export type CategoryId = 'environment' | 'terrain' | 'tiles' | 'analysis' | 'effects' | 'data' | 'motion'

export interface FeatureMeta {
  /** 与目录名、路由参数一致，kebab-case。 */
  id: string
  title: string
  category: CategoryId
  /** 一句话说明用户能看到什么，不写实现方式。 */
  summary: string
  /** 进入功能时的镜头，角度单位为度。 */
  view: { lng: number; lat: number; height: number; heading: number; pitch: number }
  params?: Record<string, ParamSpec>
  actions?: { id: string; label: string; primary?: boolean }[]
}

export interface Reading { label: string; value: string }

export interface FeatureHandle {
  /** 参数对象已先被更新；只有需要额外动作（重建几何、改 uniform）时才实现。 */
  onParam?(key: string, value: ParamValue): void
  actions?: Record<string, () => void | Promise<void>>
}

export type FeatureSetup = (
  ctx: FeatureContext,
  params: Record<string, any>,
) => FeatureHandle | void | Promise<FeatureHandle | void>
