import os

import numpy as np
from PIL import Image

os.chdir('/workspace/project/cesium-vue-vite')
D = 'src/cesium/features/clouds/'


def edit(path, pairs):
    s = open(path, encoding='utf8').read()
    for a, b in pairs:
        assert s.count(a) == 1, (path, s.count(a), a[:80])
        s = s.replace(a, b)
    open(path, 'w', encoding='utf8').write(s)


edit('src/cesium/engine/cesium-internals.d.ts', [('  export const Texture3D: any\n', '  export const Texture: any\n  export const Texture3D: any\n')])
edit(D + 'textures.ts', [
    ('async function loadBitmap(url: string, signal: AbortSignal)', '/** WebGL 上传 ImageBitmap 时不会翻转，需要翻转的在解码时处理。 */\nasync function loadBitmap(url: string, signal: AbortSignal, imageOrientation: ImageOrientation)'),
    ("{ colorSpaceConversion: 'none', premultiplyAlpha: 'none' }", "{ colorSpaceConversion: 'none', premultiplyAlpha: 'none', imageOrientation }"),
    ("loadBitmap('/textures/clouds/noise.webp', signal)", "loadBitmap('/textures/clouds/noise.webp', signal, 'from-image')"),
    ("loadBitmap('/textures/clouds/cover.webp', signal)", "loadBitmap('/textures/clouds/cover.webp', signal, 'flipY')"),
])
edit(D + 'shader.ts', [
    ('const float SHAPE_SIZE = 30000.0;', 'const float SHAPE_SIZE = 42000.0;'),
    ('const float DETAIL_SIZE = 3600.0;', 'const float DETAIL_SIZE = 5200.0;'),
    ('footprint / 234.0', 'footprint / 328.0'),
    ('footprint / 28.0', 'footprint / 41.0'),
    ('  float top = mix(0.38, 1.0, smoothstep(0.25, 0.95, cover));', '  float top = mix(0.45, 1.0, smoothstep(0.15, 0.85, cover));'),
    ('  float smooth_ = cover * cover * profile * 0.55;\n', '  // 云量图就是俯视时的不透明度，反推出对应的密度，远看才与真实云图一致。\n  float smooth_ = -log(1.0 - 0.97 * cover) * profile / (EXTINCTION * u_thickness * top * 0.68);\n'),
    ('  float amount = mix(0.30, 0.88, cover);', '  float amount = mix(0.36, 0.92, cover);'),
    ('float henyey(', '''// 远处一步跨过整层云，算不出自遮挡，用朝太阳方向的云量差补出明暗起伏。
float relief(vec3 p, vec3 sun, float cover, float footprint) {
  vec3 up = normalize(p);
  vec3 along = sun - up * dot(sun, up);
  float reach = max(footprint * 2.5, 9000.0);
  float toward = coverAt(p + normalize(along + 1e-4) * reach, footprint);
  return 1.0 + clamp((cover - toward) * 0.9, -0.38, 0.22) * smoothstep(0.05, 0.5, length(along));
}

float henyey('''),
    ('    vec3 radiance = sunColor * scatter(tau, cosSun) * 0.60 + sky * 0.62;',
     '    float farShade = footprint > 1200.0 ? mix(1.0, relief(p, sun, cover, footprint), smoothstep(1200.0, 6000.0, footprint)) : 1.0;\n'
     '    vec3 radiance = (sunColor * scatter(tau, cosSun) * 1.15 + sky * 0.60) * farShade;'),
    ('  light = 1.0 - exp(-light * 1.55);', '  // 只压缩高光，保留云的白色和暗部层次。\n  vec3 color = light / weightSum;\n  color = color * (1.0 + color / 6.25) / (1.0 + color * 0.72);\n  light = min(color * 1.12, 1.0) * weightSum;'),
    ('0.42 + 0.58 * exp(', '0.5 + 0.5 * exp('),
])

cover = np.asarray(Image.open('public/textures/clouds/cover.webp').convert('L'), np.float32) / 255
H, W = cover.shape
print('places with broken cloud (mean .45-.65 within ~60 km, high contrast):')
found = []
for lat in np.arange(-45, 50, 1.0):
    for lng in np.arange(60, 180, 1.0):
        y, x = int((90 - lat) / 180 * H), int((lng + 180) / 360 * W)
        w = cover[y - 6:y + 7, x - 6:x + 7]
        if w.shape == (13, 13) and 0.45 < w.mean() < 0.65:
            found.append((round(float(w.std()), 3), round(float(w.mean()), 2), lng, lat))
for f in sorted(found, reverse=True)[:12]:
    print(f)
for name, lng, lat in [('taiwan', 121, 24), ('hawaii', -156, 20), ('sichuan', 103.6, 31), ('philippine sea', 128, 18), ('fuji', 138.7, 35.4)]:
    y, x = int((90 - lat) / 180 * H), int((lng + 180) / 360 * W)
    print(name, cover[y - 6:y + 7, x - 6:x + 7].mean().round(2))
