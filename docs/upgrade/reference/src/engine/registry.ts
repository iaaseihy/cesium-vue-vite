import type { CategoryId, FeatureMeta, FeatureSetup } from './types'

export const CATEGORIES: { id: CategoryId; label: string }[] = [
  { id: 'environment', label: '自然环境' },
  { id: 'terrain', label: '地形与土方' },
  { id: 'tiles', label: '三维模型' },
  { id: 'analysis', label: '空间分析' },
  { id: 'effects', label: '视觉特效' },
  { id: 'data', label: '数据图层' },
  { id: 'motion', label: '漫游与轨迹' },
]

/** meta 随首屏加载用于渲染列表，index 按需加载，因此新增功能不会增大首屏体积。 */
const metas = import.meta.glob<FeatureMeta>('../features/*/meta.ts', { eager: true, import: 'default' })
const setups = import.meta.glob<FeatureSetup>('../features/*/index.ts', { import: 'default' })

export const features: FeatureMeta[] = Object.values(metas)

export function findFeature(id: string): FeatureMeta | undefined {
  return features.find((feature) => feature.id === id)
}

export function loadSetup(id: string): Promise<FeatureSetup> {
  const load = setups[`../features/${id}/index.ts`]
  if (!load) throw new Error(`功能 ${id} 缺少 index.ts，或 meta.id 与目录名不一致`)
  return load()
}
