import os

os.chdir('/workspace/project/cesium-vue-vite')
C = 'src/cesium/features/'


def edit(path, pairs):
    s = open(path, encoding='utf8').read()
    for a, b in pairs:
        assert s.count(a) == 1, (path, s.count(a), a[:80])
        s = s.replace(a, b)
    open(path, 'w', encoding='utf8').write(s)


edit('src/cesium/lib/looks.ts', [
    ("  ctx.set(base, 'saturation', 0.45)\n", "  ctx.set(base, 'saturation', 0.45)\n  ctx.set(ctx.scene.globe, 'showWaterEffect', false)\n"),
    ("'2026-06-21T13:20:00Z'", "'2026-06-21T15:00:00Z'"),
    ("  ctx.set(viewer.shadowMap, 'maximumDistance', 5000)\n", "  ctx.set(viewer.shadowMap, 'maximumDistance', 3500)\n  ctx.set(viewer.shadowMap, 'size', 4096)\n"),
    ("  ctx.set(viewer.shadowMap, 'darkness', 0.45)\n",
     "  ctx.set(viewer.shadowMap, 'darkness', 0.6)\n"
     "  // 引擎默认的偏移太小，墙面会出现条纹状的自阴影。\n"
     "  const bias = (viewer.shadowMap as any)._primitiveBias\n"
     "  ctx.set(bias, 'depthBias', 0.0004)\n"
     "  ctx.set(bias, 'normalOffsetScale', 0.6)\n"),
])
edit(C + 'cluster/index.ts', [
    ("  ctx.set(base, 'saturation', 0.5)\n", "  ctx.set(base, 'saturation', 0.5)\n  ctx.set(ctx.scene.globe, 'showWaterEffect', false)\n"),
])
edit(C + 'clouds/shader.ts', [
    # 细节与像素一样大时只会变成颗粒，提前淡出。
    ('if (detailed && d > 0.0 && footprint < 400.0) {', 'if (detailed && d > 0.0 && footprint < 240.0) {'),
    ('smoothstep(400.0, 120.0, footprint)', '(1.0 - smoothstep(60.0, 240.0, footprint))'),
])
