import os

os.chdir('/workspace/project/cesium-vue-vite')


def edit(path, pairs):
    s = open(path, encoding='utf8').read()
    for a, b in pairs:
        assert s.count(a) == 1, (path, s.count(a), a[:80])
        s = s.replace(a, b)
    open(path, 'w', encoding='utf8').write(s)


def write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, 'w', encoding='utf8').write(text)


write('src/cesium/lib/beijingTime.ts', '''import { JulianDate } from 'cesium'

/** 夏至当天的北京时间（小时，可带小数）换算成场景时间。 */
export const beijingTime = (hour: number): JulianDate =>
  JulianDate.addHours(JulianDate.fromIso8601('2026-06-21T00:00:00Z'), hour - 8, new JulianDate())
''')
edit('src/cesium/engine/cesium-internals.d.ts', [
    ('  export const DrawCommand: any\n', '  export const ComputeCommand: any\n  export const DrawCommand: any\n  export const ShaderSource: any\n')])
edit('src/cesium/features/clouds/index.ts', [
    ('Ellipsoid, JulianDate, PostProcessStage,', 'Ellipsoid, PostProcessStage,'),
    ("import { COMPOSITE, MARCH }", "import { beijingTime } from '@/cesium/lib/beijingTime'\nimport { COMPOSITE, MARCH }"),
    ('''  // 参数是北京时间，换算成世界时。
  const timeAt = (hour: number) => JulianDate.addHours(JulianDate.fromIso8601('2026-06-21T00:00:00Z'), hour - 8, new JulianDate())
''', ''),
    ("'currentTime', timeAt(params.hour)", "'currentTime', beijingTime(params.hour)"),
    ('currentTime = timeAt(value as number)', 'currentTime = beijingTime(value as number)'),
])
edit('src/cesium/features/clouds/shader.ts', [
    # 5 个采样按 4 像素宽的方框加权，正好抵消 4×4 抖动，不留网点。
    ('floor(pixel) - 1.0;', 'floor(pixel + 0.5) - 2.0;'),
    ('for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) {', 'for (int y = 0; y < 5; y++) for (int x = 0; x < 5; x++) {'),
    ('vec2 w = max(2.0 - abs(at - pixel), 0.0);', 'vec2 w = clamp(2.5 - abs(at - pixel), 0.0, 1.0);'),
    ('与 4×4 抖动对应的 4×4 滤波，去掉颗粒', '按 4 像素宽的方框滤波，正好抵消 4×4 抖动'),
    # 近处看黄昏更暖；从太空看晨昏线则收敛，否则是一条粉色的带子。
    ('mix(vec3(1.0, 0.55, 0.30), vec3(1.0, 0.97, 0.93), smoothstep(-0.05, 0.24, elevation)) * day',
     'mix(mix(vec3(1.25, 0.56, 0.24), vec3(0.85, 0.60, 0.44), smoothstep(300.0, 6000.0, footprint)), vec3(1.0, 0.97, 0.93), smoothstep(-0.05, 0.26, elevation)) * day'),
])

write('src/cesium/features/ocean/shader.ts', '''import { TILES } from './WaveField'

export const WATER = /* glsl */ `
uniform sampler2D swell;
uniform sampler2D chop;
uniform sampler2D ripple;
uniform vec4 cameraTileA;
uniform vec4 cameraTileB;
uniform vec3 east;
uniform vec3 north;
uniform float windSpeed;
uniform float foamAmount;
uniform float opacity;
uniform vec4 deepColor;
uniform vec4 scatterColor;

vec3 skyColor(float elevation, float sunElevation, float towardSun) {
  float day = smoothstep(-0.12, 0.25, sunElevation);
  float low = 1.0 - smoothstep(0.0, 0.35, sunElevation);
  vec3 zenith = vec3(0.13, 0.29, 0.58);
  vec3 horizon = mix(vec3(0.62, 0.76, 0.88), vec3(0.95, 0.66, 0.42), low * (0.35 + 0.65 * towardSun));
  return mix(horizon, zenith, pow(clamp(elevation, 0.0, 1.0), 0.42)) * mix(0.02, 1.0, day);
}

czm_material czm_getMaterial(czm_materialInput materialInput) {
  czm_material material = czm_getDefaultMaterial(materialInput);
  float water = smoothstep(0.35, 0.65, materialInput.waterMask);
  vec3 toEye = czm_inverseViewRotation * materialInput.positionToEyeEC;
  vec2 offset = -vec2(dot(toEye, east), dot(toEye, north));
  float dist = length(toEye);

  vec4 a = texture(swell, (cameraTileA.xy + offset) / ${TILES[0].toFixed(1)});
  vec4 b = texture(chop, (cameraTileA.zw + offset) / ${TILES[1].toFixed(1)});
  vec4 c = texture(ripple, (cameraTileB.xy + offset) / ${TILES[2].toFixed(1)});
  // 同一张贴图放大几十倍当作阵风，让远处海面有明暗斑块，而不是一片均匀的颜色。
  float gust = texture(chop, (cameraTileB.zw + offset) / 5200.0).x + texture(swell, (cameraTileB.zw + offset) / 26000.0).x;
  gust = clamp(1.0 + gust * 4.0, 0.45, 1.7);
  if (water <= 0.0) { material.alpha = 0.0; return material; }

  vec3 view = toEye / dist;
  vec3 up = normalize((czm_viewerPositionWC - toEye) * vec3(1.0, 1.0, 1.0067395));
  vec2 slope = a.xy + b.xy + c.xy * gust;
  // 贴图缩小后被平均掉的坡度不能丢，转成粗糙度，远处因此仍有正确的反光带，也不会出现摩尔纹。
  float variance = max(a.z - dot(a.xy, a.xy), 0.0) + max(b.z - dot(b.xy, b.xy), 0.0) + max(c.z - dot(c.xy, c.xy), 0.0) * gust;
  variance = max(variance, 0.0012);
  vec3 normal = normalize(up - east * slope.x - north * slope.y);
  float facing = max(dot(normal, view), 0.0);
  normal = normalize(normal + view * max(0.04 - dot(normal, view), 0.0));

  float sigma = sqrt(variance);
  float fresnel = 0.02 + 0.98 * pow(1.0 - facing, 5.0 * exp(-2.69 * sigma)) / (1.0 + 22.7 * pow(sigma, 1.5));
  vec3 sun = czm_sunDirectionWC;
  float sunElevation = dot(up, sun);
  float day = smoothstep(-0.08, 0.22, sunElevation);

  vec3 mirrored = reflect(-view, normal);
  float elevation = abs(dot(mirrored, up)) + sigma * 0.35;
  vec3 flatSun = normalize(sun - up * sunElevation + 1e-4);
  vec3 sky = skyColor(elevation, sunElevation, pow(max(dot(normalize(mirrored - up * dot(mirrored, up) + 1e-4), flatSun), 0.0), 3.0));

  // 逆光看波峰时，光从薄薄的浪尖透过来。
  float crest = clamp(length(slope) * 1.6, 0.0, 1.0);
  float through = pow(max(dot(-view, sun), 0.0), 3.0) * crest;
  vec3 body = deepColor.rgb * (0.45 + 0.55 * max(sunElevation, 0.0)) + scatterColor.rgb * (0.10 + 0.22 * crest * max(sunElevation, 0.0) + 0.55 * through);

  vec3 halfway = normalize(view + sun);
  float cosHalf = max(dot(normal, halfway), 0.05);
  float tanSquared = (1.0 - cosHalf * cosHalf) / (cosHalf * cosHalf);
  float facets = exp(-tanSquared / (variance * 2.0)) / (czm_twoPi * variance * pow(cosHalf, 4.0));
  float glintFresnel = 0.02 + 0.98 * pow(1.0 - max(dot(view, halfway), 0.0), 5.0);
  float glint = glintFresnel * facets / (4.0 * max(facing, 0.12)) * smoothstep(-0.02, 0.06, sunElevation);
  vec3 sunColor = mix(vec3(1.0, 0.55, 0.26), vec3(1.0, 0.95, 0.86), smoothstep(0.0, 0.35, sunElevation));

  vec3 color = mix(body * day, sky, clamp(fresnel, 0.0, 1.0)) + sunColor * (1.0 - exp(-glint * 2.4));
  // 浪花要在大浪和风浪同时挤压的地方才出现，否则像均匀撒盐。
  float foam = clamp((a.w * 0.55 + b.w * 0.75) * (0.35 + 0.9 * c.w + 0.8 * a.w) * foamAmount, 0.0, 1.0);
  foam *= mix(1.0, 0.6, smoothstep(2000.0, 20000.0, dist));
  color = mix(color, vec3(0.86, 0.90, 0.92) * mix(0.05, 0.95, day), foam);

  material.diffuse = color;
  material.alpha = water * mix(opacity, 1.0, clamp(fresnel + glint + foam, 0.0, 1.0));
  return material;
}`
''')

write('src/cesium/features/ocean/index.ts', '''import { Cartesian3, Color, Material, Matrix4, Transforms } from 'cesium'
import { beijingTime } from '@/cesium/lib/beijingTime'
import type { FeatureSetup } from '@/cesium/types'
import { WATER } from './shader'
import { TILES, WaveField } from './WaveField'

/** 相机离开原点这么远就重设局部坐标系，保证坐标精度，也让波面始终贴着当地海平面。 */
const REBASE_DISTANCE = 60000

const setup: FeatureSetup = (ctx, params) => {
  const { scene, viewer } = ctx
  const { globe, camera } = scene
  const field = new WaveField((scene as any).context)
  field.setWind(params.wind, params.direction)
  const material = new Material({
    translucent: false,
    fabric: {
      uniforms: {
        swell: Material.DefaultImageId, chop: Material.DefaultImageId, ripple: Material.DefaultImageId,
        cameraTileA: { x: 0, y: 0, z: 0, w: 0 }, cameraTileB: { x: 0, y: 0, z: 0, w: 0 },
        east: new Cartesian3(1, 0, 0), north: new Cartesian3(0, 1, 0),
        windSpeed: params.wind, foamAmount: params.foam, opacity: params.opacity,
        deepColor: Color.fromCssColorString(params.deepColor), scatterColor: Color.fromCssColorString(params.scatterColor),
      },
      source: WATER,
    },
  })
  Object.assign(material.uniforms, { swell: field.textures[0], chop: field.textures[1], ripple: field.textures[2] })
  ctx.onDispose(() => material.destroy())
  scene.primitives.add(field)
  ctx.onDispose(() => scene.primitives.remove(field))
  ctx.set(globe, 'material', material)
  ctx.set(globe, 'showWaterEffect', false)
  ctx.set(globe, 'enableLighting', true)
  ctx.set(viewer.clock, 'currentTime', beijingTime(params.hour))

  const origin = new Cartesian3(), toLocal = new Matrix4(), local = new Cartesian3()
  const wrap = (value: number, size: number) => ((value % size) + size) % size
  const started = performance.now()
  ctx.listen(scene.preUpdate, () => {
    field.time = ((performance.now() - started) / 1000) * params.speed
    const { uniforms } = material
    if (Cartesian3.distance(camera.positionWC, origin) > REBASE_DISTANCE) {
      Cartesian3.clone(camera.positionWC, origin)
      const frame = Transforms.eastNorthUpToFixedFrame(origin)
      Matrix4.inverseTransformation(frame, toLocal)
      Cartesian3.fromElements(frame[0], frame[1], frame[2], uniforms.east)
      Cartesian3.fromElements(frame[4], frame[5], frame[6], uniforms.north)
    }
    const { x, y } = Matrix4.multiplyByPoint(toLocal, camera.positionWC, local)
    uniforms.cameraTileA = { x: wrap(x, TILES[0]), y: wrap(y, TILES[0]), z: wrap(x, TILES[1]), w: wrap(y, TILES[1]) }
    uniforms.cameraTileB = { x: wrap(x, TILES[2]), y: wrap(y, TILES[2]), z: x, w: y }
  })
  return {
    onParam(key, value) {
      if (key === 'wind' || key === 'direction') field.setWind(params.wind, params.direction)
      if (key === 'wind') material.uniforms.windSpeed = value
      if (key === 'foam') material.uniforms.foamAmount = value
      if (key === 'opacity') material.uniforms.opacity = value
      if (key === 'hour') viewer.clock.currentTime = beijingTime(value as number)
      if (key === 'deepColor' || key === 'scatterColor') material.uniforms[key] = Color.fromCssColorString(value as string)
    },
  }
}

export default setup
''')

write('src/cesium/features/ocean/meta.ts', '''import type { FeatureMeta } from '@/cesium/types'

const meta: FeatureMeta = {
  id: 'ocean',
  title: '全球水体',
  category: 'environment',
  summary: '海浪随风速和风向变化，阳光在海面铺出光带，从浪尖到太空都连续。',
  view: { lng: 122.9, lat: 24.2, height: 42, heading: 78, pitch: -7 },
  params: {
    hour: { type: 'range', label: '北京时间', min: 0, max: 24, step: 0.25, default: 6.5, unit: '时' },
    wind: { type: 'range', label: '风速', min: 1, max: 22, step: 0.5, default: 8, unit: 'm/s' },
    direction: { type: 'range', label: '风向', min: 0, max: 359, step: 1, default: 60, unit: '°' },
    foam: { type: 'range', label: '浪花', min: 0, max: 2, step: 0.05, default: 1 },
    speed: { type: 'range', label: '时间流速', min: 0, max: 3, step: 0.1, default: 1 },
    opacity: { type: 'range', label: '不透明度', min: 0, max: 1, step: 0.01, default: 0.94 },
    deepColor: { type: 'color', label: '深水颜色', default: '#04283a' },
    scatterColor: { type: 'color', label: '透光颜色', default: '#1f8f8a' },
  },
}

export default meta
''')
