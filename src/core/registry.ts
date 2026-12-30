import type { Component } from 'vue'
import type { BaseMeta, BlockId, Setup } from './types'

export interface Feature extends BaseMeta { block: BlockId; thumb?: string }

export const BLOCKS: { id: BlockId; label: string; categories: { id: string; label: string }[] }[] = [
  {
    id: 'cesium', label: 'Cesium',
    categories: [
      { id: 'environment', label: '自然环境' },
      { id: 'terrain', label: '地形与土方' },
      { id: 'tiles', label: '三维模型' },
      { id: 'analysis', label: '空间分析' },
      { id: 'effects', label: '视觉特效' },
      { id: 'data', label: '数据图层' },
      { id: 'motion', label: '漫游与轨迹' },
    ],
  },
  {
    id: 'three', label: 'Three.js',
    categories: [
      { id: 'scene', label: '场景' },
      { id: 'shader', label: '着色器' },
      { id: 'animation', label: '动画' },
    ],
  },
  { id: 'pages', label: '通用能力', categories: [{ id: 'account', label: '账号' }, { id: 'dashboard', label: '大屏' }, { id: 'device', label: '设备' }] },
]

/** meta 随首屏加载用于渲染列表，实现按需加载，因此新增功能不会增大首屏体积。 */
const metas = import.meta.glob<BaseMeta>(['../cesium/features/*/meta.ts', '../three/features/*/meta.ts', '../pages/*/meta.ts'], { eager: true, import: 'default' })
const setups = import.meta.glob<Setup<any>>(['../cesium/features/*/index.ts', '../three/features/*/index.ts'], { import: 'default' })
const pages = import.meta.glob<Component>('../pages/*/index.vue', { import: 'default' })

/** 列表里的缩略图，由 npm run thumbs 生成；没有时显示占位色块。 */
const thumbs = import.meta.glob<string>(['../cesium/features/*/thumb.webp', '../three/features/*/thumb.webp', '../pages/*/thumb.webp'], { eager: true, query: '?url', import: 'default' })

export const features: Feature[] = Object.entries(metas).map(([path, meta]) => ({
  ...meta, block: path.split('/')[1] as BlockId, thumb: thumbs[path.replace('meta.ts', 'thumb.webp')],
}))

export function findFeature(id: string): Feature | undefined {
  return features.find((feature) => feature.id === id)
}

function pick<T>(modules: Record<string, () => Promise<T>>, id: string, file: string): Promise<T> {
  const path = Object.keys(modules).find((key) => key.endsWith(`/${id}/${file}`))
  if (!path) throw new Error(`功能 ${id} 缺少 ${file}，或 meta.id 与目录名不一致`)
  return modules[path]()
}

export const loadSetup = <C>(id: string): Promise<Setup<C>> => pick(setups, id, 'index.ts')
export const loadPage = (id: string): Promise<Component> => pick(pages, id, 'index.vue')
