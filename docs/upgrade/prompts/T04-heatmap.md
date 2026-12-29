# T04 热力图

你在一个 Vue 3 + TypeScript 项目里工作，当前目录就是项目根目录，分支是 `upgrade`，不要动 `main`。只完成下面这一个任务，不要顺手改别的。

## 开始前

1. 完整阅读 `AGENTS.md`，里面的规则必须遵守。
2. 阅读参考功能：`src/cesium/features/cluster/`、`src/cesium/features/light-wall/`。
3. 运行 `git status`，确认没有未提交的改动。有就停下来告诉我。

## 任务

新建目录：`src/cesium/features/heatmap/`。`meta.id` 与目录名相同，菜单和路由会自动出现。

标“已实测”的做法在当前版本里跑通过，直接用。标“未实测”的如果走不通，可以换做法，但要在回复里说明原因。
`legacy/` 里的旧代码只用来了解效果和取数据，不要复制它的写法。

- 分类：`data`。旧路由：`/heatmap2d`、`/heatmap2d2`、`/heatmap3d`、`/threeHeatmap`。立体部分已实测。
- 数据：`legacy/public/static/geojson/heatMap.json` 复制为 `public/data/heatmap.json`。521 个点，权重是 `properties.num`，范围约为经度 117.93 至 118.20，纬度 36.71 至 36.92。
- 在 `src/lib/heatField.ts` 把点累加成规则网格并归一化，写单元测试：单点时最大值在该点，结果都在 0 到 1 之间。
- 平面模式：网格画进 canvas，用 `SingleTileImageryProvider.fromUrl` 加 `ctx.addImagery`。
- 立体模式：用网格生成 `Geometry`，经 `GeometryPipeline.computeNormal`，外观用 `MaterialAppearance`，材质用 `Material.fromType('Image', { image: canvas })`。canvas 第一行是北边，网格第一行是南边，注意翻转。
- 参数：显示方式（平面、立体）、影响半径、高度、不透明度。

## 完成标准

- 两种方式的热点位置一致。
- 低值区域逐渐透明，看不出矩形边界。

## 检查和交付

1. 先单独检查：`npm run build && node scripts/smoke.mjs heatmap`。
2. 再运行 `npm run check`，必须退出码为 0。失败就修功能代码，不要改 `scripts/`、`sceneCensus` 或已有的测试来让它通过。
3. 查看截图 `.smoke/heatmap.png`，确认真的能看到效果。如果你看不了图片，就在回复里写“画面未确认”，由我来看。
4. 提交到当前分支，不要推送：`git add -A && git commit -m "feat(T04): 添加热力图"`。
5. 回复我：改了哪些文件，检查结果，每条完成标准是否满足，哪些没有验证，有没有偏离任务要求。

遇到没写清又会影响结果的问题，停下来问我，不要猜。
