import {
  Cartesian2, Cartesian3, Cesium3DTileStyle, ClockRange, Color, HeadingPitchRange, HeightReference, JulianDate,
  Matrix4, SampledPositionProperty, ScreenSpaceEventType, createOsmBuildingsAsync,
} from 'cesium'
import type { FeatureSetup } from '@/cesium/types'

interface Route { line: string; samples: [number, number, number][] }
const colors = ['#ff714f', '#2adedc', '#ffbf42', '#ad86ff', '#42a5ff', '#ff72bd']
const start = 6 * 3600 + 22 * 60
const midnight = JulianDate.fromIso8601('2017-07-31T16:00:00Z')
const at = (seconds: number) => JulianDate.addSeconds(midnight, seconds, new JulianDate())

const setup: FeatureSetup = async (ctx, params) => {
  const response = await ctx.guard(fetch('/data/transit.json', { signal: ctx.signal }))
  if (!response.ok) throw new Error('无法读取历史公交数据，请检查线路文件')
  const routes: Route[] = await ctx.guard(response.json())
  const tiles = await ctx.addTileset(createOsmBuildingsAsync())
  tiles.style = new Cesium3DTileStyle({ color: "color('#e4ecf2')" })
  ctx.set(ctx.viewer.imageryLayers.get(0), 'brightness', 0.45)
  ctx.set(ctx.viewer.imageryLayers.get(0), 'saturation', 0.2)
  const clock = ctx.viewer.clock
  ctx.set(clock, 'startTime', at(start))
  ctx.set(clock, 'stopTime', at(start + 9380))
  ctx.set(clock, 'currentTime', at(start + params.minute * 60))
  ctx.set(clock, 'clockRange', ClockRange.LOOP_STOP)
  ctx.set(clock, 'multiplier', params.speed)
  ctx.set(clock, 'shouldAnimate', true)
  const buses = routes.map(({ line, samples }, i) => {
    const color = Color.fromCssColorString(colors[i % colors.length])
    const positions = samples.map(([, x, y]) => Cartesian3.fromDegrees(x, y, 30))
    const position = new SampledPositionProperty()
    position.addSamples(samples.map(([s]) => at(s)), positions)
    const path = ctx.addEntity({ polyline: { positions, clampToGround: true, material: color, width: 5 } })
    const bus = ctx.addEntity({
      name: `${line} 号轨迹`, position,
      point: { color, pixelSize: 16, outlineColor: Color.WHITE, outlineWidth: 3,
        heightReference: HeightReference.CLAMP_TO_GROUND, disableDepthTestDistance: Infinity },
      label: { text: line, font: 'bold 15px sans-serif', showBackground: true, backgroundColor: Color.BLACK.withAlpha(0.85),
        fillColor: color, pixelOffset: new Cartesian2(0, -27), disableDepthTestDistance: Infinity },
    })
    return { bus, path, position }
  })
  let selected: typeof buses[number] | undefined, previous = -1
  const { camera } = ctx.scene
  ctx.onInput(ScreenSpaceEventType.LEFT_CLICK, ({ position }) => {
    const id = ctx.scene.pick(position)?.id
    selected = buses.find(item => item.bus === id)
    previous = -1
  })
  ctx.listen(clock.onTick, () => {
    if (selected) {
      const point = selected.position.getValue(clock.currentTime)
      if (point) {
        camera.lookAt(point, new HeadingPitchRange(0, -0.6, 640))
        camera.lookAtTransform(Matrix4.IDENTITY)
      } else selected = undefined
    }
    const seconds = Math.floor(JulianDate.secondsDifference(clock.currentTime, midnight))
    if (previous === seconds) return
    previous = seconds
    params.minute = Math.floor((seconds - start) / 60)
    const time = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60].map(v => String(v).padStart(2, '0')).join(':')
    const active = buses.filter(b => b.position.getValue(clock.currentTime)).length
    ctx.report([{ label: '北京时间', value: time }, { label: '在途车辆', value: `${active} / 18` },
      { label: '镜头', value: selected?.bus.name ?? '自由视角' }])
  })
  return { onParam(key) {
    if (key === 'minute') clock.currentTime = at(start + params.minute * 60)
    if (key === 'speed') clock.multiplier = params.speed
    if (key === 'buildings') tiles.show = params.buildings
    if (key === 'paths') buses.forEach(b => { b.path.show = params.paths })
  }, actions: {
    play() { clock.shouldAnimate = !clock.shouldAnimate },
    overview() {
      selected = undefined; previous = -1
      camera.flyTo({ destination: Cartesian3.fromDegrees(114.31, 30.539, 49000), duration: 1.2 })
    },
  } }
}
export default setup
