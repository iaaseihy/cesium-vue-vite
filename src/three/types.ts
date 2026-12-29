import type { BaseMeta, Setup } from '@/core/types'
import type { ThreeContext } from './engine/ThreeContext'

export type { FeatureHandle, ParamValue, Reading } from '@/core/types'

export interface FeatureMeta extends BaseMeta {
  category: 'scene' | 'shader' | 'animation'
  /** 进入功能时的镜头，单位与场景一致，fov 为角度。 */
  view: { position: [number, number, number]; target: [number, number, number]; fov?: number }
}

export type FeatureSetup = Setup<ThreeContext>
