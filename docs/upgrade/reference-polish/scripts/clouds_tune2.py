import os

os.chdir('/workspace/project/cesium-vue-vite')


def edit(path, pairs):
    s = open(path, encoding='utf8').read()
    for a, b in pairs:
        assert s.count(a) == 1, (path, s.count(a), a[:80])
        s = s.replace(a, b)
    open(path, 'w', encoding='utf8').write(s)


edit('src/cesium/features/clouds/shader.ts', [
    # 叠加一层更大尺度的起伏，云团才有大有小。
    ('  float amount = mix(0.36, 0.92, cover);',
     '  float broad = textureLod(u_noise, (p + wind) / (SHAPE_SIZE * 4.3) + 0.31, log2(max(footprint / 1410.0, 1.0))).r;\n'
     '  shape = mix(shape, broad, 0.28);\n'
     '  float amount = mix(0.36, 0.92, cover) + (broad - 0.5) * 0.22;'),
    # 自遮挡算得不够细时，提前用云量差补明暗。
    ('footprint > 1200.0 ? mix(1.0, relief(p, sun, cover, footprint), smoothstep(1200.0, 6000.0, footprint)) : 1.0;',
     'footprint > 300.0 ? mix(1.0, relief(p, sun, cover, footprint), smoothstep(300.0, 3000.0, footprint)) : 1.0;'),
    ('mix(vec3(1.0, 0.42, 0.18), vec3(1.0, 0.97, 0.93), smoothstep(-0.04, 0.38, elevation)) * day',
     'mix(vec3(1.0, 0.55, 0.30), vec3(1.0, 0.97, 0.93), smoothstep(-0.05, 0.24, elevation)) * day'),
    ('sunColor * scatter(tau, cosSun) * 1.15 + sky * 0.60', 'sunColor * scatter(tau, cosSun) * 0.92 + sky * 0.52'),
])
