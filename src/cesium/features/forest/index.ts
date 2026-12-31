import { qualityOf } from '@/lib/quality'
import type { FeatureSetup } from '@/cesium/types'
import { beijingTime } from '@/cesium/lib/beijingTime'
import { drawPolygon } from '@/cesium/tools/drawPolygon'
import { formatNumber } from '@/lib/format'
import { squareRing, toRing, type LngLat } from '@/lib/geo'
import { SPECIES } from '@/lib/landCover'
import { loadForestAssets } from './assets'
import { Forest } from './Forest'
import { plantForest, type PlantOptions } from './plant'

const setup: FeatureSetup = async (ctx, params) => {
  const { scene, viewer } = ctx
  const context = (scene as any).context
  let ring: LngLat[] = squareRing(103.606, 31.005, 0.008)
  let forest: Forest | undefined
  let generation = 0

  ctx.set(viewer.clock, 'currentTime', beijingTime(params.hour))
  ctx.set(scene.globe, 'enableLighting', true)
  const assets = await ctx.guard(loadForestAssets(context, ctx.signal), (value) => value.destroy())
  ctx.onDispose(() => assets.destroy())
  const removeForest = () => { if (forest) scene.primitives.remove(forest); forest = undefined }
  ctx.onDispose(removeForest)

  const plant = async () => {
    const current = ++generation
    const { trees, modelMatrix, candidates } = await ctx.guard(plantForest(viewer, ring, params as PlantOptions))
    if (current !== generation) return
    removeForest()
    forest = scene.primitives.add(new Forest(context, assets, trees, modelMatrix)) as Forest
    forest.wind = params.wind
    forest.setQuality(qualityOf(params.quality))
    const share = (names: readonly string[]) => `${formatNumber(trees.filter((tree) => names.includes(SPECIES[tree.species])).length)} 棵`
    ctx.report([
      { label: '树木总数', value: `${formatNumber(trees.length)} 棵` },
      { label: '松和云杉', value: share(['spruce', 'pine']) },
      { label: '阔叶', value: share(['oak', 'ash', 'birch']) },
      { label: '灌木', value: share(['bush']) },
      { label: '不适合种的位置', value: `${formatNumber(candidates - trees.length)} 处` },
    ])
  }

  await plant()
  const started = performance.now()
  ctx.listen(scene.preUpdate, () => { if (forest) forest.time = (performance.now() - started) / 1000 })
  let pending = 0
  ctx.onDispose(() => clearTimeout(pending))
  return {
    onQuality: (quality) => forest?.setQuality(quality),
    onParam(key, value) {
      if (key === 'hour') { viewer.clock.currentTime = beijingTime(value as number); return }
      if (key === 'wind') { if (forest) forest.wind = value as number; return }
      clearTimeout(pending)
      pending = window.setTimeout(() => plant().catch((error) => {
        if (!ctx.disposed) ctx.report([{ label: '未能重种', value: error.message }])
      }), 250)
    },
    actions: {
      async draw() {
        ring = toRing(await ctx.guard(drawPolygon(ctx)))
        await plant()
      },
    },
  }
}

export default setup
