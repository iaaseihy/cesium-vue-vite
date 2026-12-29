import os

os.chdir('/workspace/project/cesium-vue-vite')


def edit(path, pairs):
    s = open(path, encoding='utf8').read()
    for a, b in pairs:
        assert s.count(a) == 1, (path, s.count(a), a[:80])
        s = s.replace(a, b)
    open(path, 'w', encoding='utf8').write(s)


edit('src/cesium/features/ocean/shader.ts', [
    ('  // 同一张贴图放大几十倍当作阵风',
     '  // 细波再缩小一次，贴近海面时才不发糊。\n'
     '  vec4 e = texture(ripple, (cameraTileB.xy + offset).yx * vec2(1.0, -1.0) / 3.1);\n'
     '  // 同一张贴图放大几十倍当作阵风'),
    ('  vec2 slope = a.xy + b.xy + c.xy * gust;', '  vec2 slope = a.xy + b.xy + (c.xy + vec2(-e.y, e.x) * 0.6) * gust;'),
    ('max(c.z - dot(c.xy, c.xy), 0.0) * gust;', '(max(c.z - dot(c.xy, c.xy), 0.0) + max(e.z - dot(e.xy, e.xy), 0.0) * 0.36) * gust;'),
    ('  float foam = clamp((a.w * 0.55 + b.w * 0.75) * (0.35 + 0.9 * c.w + 0.8 * a.w) * foamAmount, 0.0, 1.0);\n',
     '  float lace = smoothstep(-0.10, 0.16, c.x + e.y * 0.8 + b.y * 0.5);\n'
     '  float foam = clamp((a.w * 0.8 + b.w * 0.6) * mix(0.18, 1.0, lace) * foamAmount, 0.0, 1.0);\n'
     '  // 浪花破碎后留下顺风的淡色条纹。\n'
     '  foam = max(foam, smoothstep(9.0, 20.0, windSpeed) * smoothstep(0.02, 0.22, gust - 1.0 + c.x * 0.4) * lace * 0.22 * foamAmount);\n'),
    ('  material.diffuse = color;\n',
     '''  // 地球光照会在材质之后再乘一次，这里先除掉，否则反光发灰。
  float lambert = max(dot(materialInput.normalEC, czm_lightDirectionEC), 0.0);
#ifdef ENABLE_VERTEX_LIGHTING
  color /= clamp(lambert * 0.9 + 0.3, 0.0, 1.0);
#elif defined(ENABLE_DAYNIGHT_SHADING)
  color /= clamp(lambert * 5.0 + 0.3, 0.0, 1.0);
#endif
  material.diffuse = color;
'''),
    ('water * mix(opacity, 1.0,', 'water * mix(opacity * mix(1.0, 0.8, smoothstep(2.0e5, 3.0e6, dist)), 1.0,'),
])
