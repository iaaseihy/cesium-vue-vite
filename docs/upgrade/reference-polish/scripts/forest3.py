import os

os.chdir('/workspace/project/cesium-vue-vite')
F = 'src/cesium/features/forest/'


def edit(path, pairs):
    s = open(path, encoding='utf8').read()
    for a, b in pairs:
        assert s.count(a) == 1, (path, s.count(a), a[:80])
        s = s.replace(a, b)
    open(path, 'w', encoding='utf8').write(s)


edit(F + 'shaders.ts', [
    ('  vec3 albedo = pow(color, vec3(2.2));\n',
     '  vec3 albedo = pow(color, vec3(2.2));\n  albedo = mix(albedo, vec3(dot(albedo, vec3(0.2126, 0.7152, 0.0722))), 0.2);\n'),
    ('(sunColor * wrap * wrap * 3.1 + sky * 0.95)', '(sunColor * wrap * wrap * 2.3 + sky * 0.62)'),
    # 补偿过头会把镂空填满，树变成一团。
    ('if (texel.a * (1.0 + level * 0.35) < 0.42) discard;', 'if (texel.a * (1.0 + level * 0.12) < 0.42) discard;'),
    ('  vec3 color = texel.rgb / texel.a * v_tint;\n',
     '  vec3 color = texel.rgb / texel.a;\n'
     '  // 缩小后枝叶间的明暗被平均掉，拉开对比补回来。\n'
     '  color *= mix(0.55, 1.2, smoothstep(0.12, 0.42, dot(color, vec3(0.3, 0.6, 0.1)))) * v_tint;\n'),
    ('v_strength = mix(0.25, 0.62, smoothstep(0.0, 0.3, sun.z));', 'v_strength = mix(0.10, 0.30, smoothstep(0.0, 0.3, sun.z));'),
])
edit('src/lib/geo.ts', [
    ('export function toRing(', '''/** 点到多边形边界的最短距离（米）。 */
export function distanceToRing(lng: number, lat: number, ring: readonly LngLat[]): number {
  const scaleX = METERS_PER_DEGREE * Math.cos((lat * Math.PI) / 180)
  const local = ring.map(([x, y]) => [(x - lng) * scaleX, (y - lat) * METERS_PER_DEGREE])
  return Math.min(...local.map(([ax, ay], i) => {
    const [bx, by] = local[(i + 1) % local.length]
    const dx = bx - ax, dy = by - ay
    const t = Math.min(1, Math.max(0, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)))
    return Math.hypot(ax + t * dx, ay + t * dy)
  }))
}

export function toRing('''),
])
edit(F + 'plant.ts', [
    ("import { METERS_PER_DEGREE, type LngLat } from '@/lib/geo'", "import { METERS_PER_DEGREE, distanceToRing, type LngLat } from '@/lib/geo'"),
    ('const SLOPE_STEP = 6\n', 'const SLOPE_STEP = 6\n/** 离边界这么近（米）开始逐渐变稀，范围边缘才不像刀切。 */\nconst EDGE_FADE = 60\n'),
    ('  const spots = candidates.flatMap(([lng, lat]) => {\n',
     '  const spots = candidates.flatMap(([lng, lat]) => {\n    if (random() > distanceToRing(lng, lat, ring) / EDGE_FADE) return []\n'),
    ('    const light = 0.44 + random() * 0.13\n',
     '    const light = (color ? 0.29 + Math.min(0.12, Math.max(0, sum / 765 - 0.12) * 0.7) : 0.35) + random() * 0.10\n'),
])
edit('tests/landCover.test.ts', [
    ('for (const color of [', 'for (const [red, green, blue] of ['),
    ('] as const) {', ']) {'),
    ('vegetationScore(...color)', 'vegetationScore(red, green, blue)'),
])
edit('.smoke/shot.mjs', [
    ("    document.querySelector('.chrome')", "    if (shot.action) __lab.runAction(shot.action)\n    document.querySelector('.chrome')"),
])
