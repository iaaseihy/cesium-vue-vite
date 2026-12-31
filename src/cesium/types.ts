import type { BaseMeta, Setup } from '@/core/types'
import type { FeatureContext } from './engine/FeatureContext'

export type { FeatureHandle, ParamValue, Reading } from '@/core/types'

export interface FeatureMeta extends BaseMeta {
  category: 'environment' | 'terrain' | 'tiles' | 'analysis' | 'effects' | 'data' | 'motion'
  /** 进入功能时的镜头，角度单位为度。 */
  view: { lng: number; lat: number; height: number; heading: number; pitch: number }
  /** 仅供列表缩略图使用。 */
  thumbView?: FeatureMeta['view']
}

export type FeatureSetup = Setup<FeatureContext>
