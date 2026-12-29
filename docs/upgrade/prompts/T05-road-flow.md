# T05 道路流光

你在一个 Vue 3 + TypeScript 项目里工作，当前目录就是项目根目录，分支是 `upgrade`，不要动 `main`。只完成下面这一个任务，不要顺手改别的。

## 开始前

1. 完整阅读 `AGENTS.md`，里面的规则必须遵守。
2. 阅读参考功能：`src/cesium/features/arc-lines/`、`src/cesium/features/light-wall/`。
3. 运行 `git status`，确认没有未提交的改动。有就停下来告诉我。

## 任务

新建目录：`src/cesium/features/road-flow/`。`meta.id` 与目录名相同，菜单和路由会自动出现。

标“已实测”的做法在当前版本里跑通过，直接用。标“未实测”的如果走不通，可以换做法，但要在回复里说明原因。
`legacy/` 里的旧代码只用来了解效果和取数据，不要复制它的写法。

- 分类：`effects`。旧路由：`/cesiumRoad`、`/trackMatte` 的动态水流线。已实测。
- 数据：`legacy/public/static/geojson/qingdaoRoad.geojson` 复制到 `public/data/`。共 2,364 条线，等级在 `properties.fclass`。
- 先调用 `GroundPrimitive.initializeTerrainHeights()`，再用 `GroundPolylinePrimitive` 加 `PolylineMaterialAppearance`，材质用 `src/cesium/lib/animatedMaterial.ts` 的 `FLOW`。
- 跳过少于两个点的线。高速和主干道画宽一些，按宽度分成两三个图元。
- 参数：颜色、速度、显示等级（全部、仅主干道）。

## 完成标准

- 道路贴合地形。
- 流光连续移动。
- 切换等级时没有残留。

## 检查和交付

1. 先单独检查：`npm run build && node scripts/smoke.mjs road-flow`。
2. 再运行 `npm run check`，必须退出码为 0。失败就修功能代码，不要改 `scripts/`、`sceneCensus` 或已有的测试来让它通过。
3. 查看截图 `.smoke/road-flow.png`，确认真的能看到效果。如果你看不了图片，就在回复里写“画面未确认”，由我来看。
4. 提交到当前分支，不要推送：`git add -A && git commit -m "feat(T05): 添加道路流光"`。
5. 回复我：改了哪些文件，检查结果，每条完成标准是否满足，哪些没有验证，有没有偏离任务要求。

遇到没写清又会影响结果的问题，停下来问我，不要猜。
