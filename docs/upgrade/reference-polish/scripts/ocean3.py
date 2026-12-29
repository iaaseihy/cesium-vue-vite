import os

os.chdir('/workspace/project/cesium-vue-vite')


def edit(path, pairs):
    s = open(path, encoding='utf8').read()
    for a, b in pairs:
        assert s.count(a) == 1, (path, s.count(a), a[:80])
        s = s.replace(a, b)
    open(path, 'w', encoding='utf8').write(s)


edit('src/cesium/features/ocean/WaveField.ts', [
    # 风越大，出现浪花的门槛越低。
    ('this.foam = 0.52 - 0.017 * Math.min(Math.max(speed - 5, 0), 17) + (speed < 5 ? 1 : 0)',
     'this.foam = 0.46 - 0.021 * Math.min(Math.max(speed - 5, 0), 17) + (speed < 5 ? 1 : 0)'),
])
edit('src/cesium/features/ocean/shader.ts', [
    ('/ 3.1);\n',
     '/ 3.1);\n'
     '  // 只在贴近海面时可见的毛细波，两层错开方向流动。\n'
     '  float near = 1.0 - smoothstep(25.0, 140.0, dist);\n'
     '  vec2 fine = near > 0.0 ? texture(ripple, (cameraTileB.xy + offset) / 1.7 + 0.21).xy + texture(ripple, (cameraTileB.xy + offset).yx / 0.9).yx * 0.7 : vec2(0.0);\n'),
    ('(c.xy + vec2(-e.y, e.x) * 0.6) * gust;', '(c.xy + vec2(-e.y, e.x) * 0.6 + fine * near * 0.55) * gust;'),
])
