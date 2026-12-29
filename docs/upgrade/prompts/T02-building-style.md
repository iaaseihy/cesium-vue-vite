# T02 建筑分层设色

你在一个 Vue 3 + TypeScript 项目里工作，当前目录就是项目根目录，分支是 `upgrade`，不要动 `main`。只完成下面这一个任务，不要顺手改别的。

## 开始前

1. 完整阅读 `AGENTS.md`，里面的规则必须遵守。
2. 阅读参考功能：`src/cesium/features/clip/`。
3. 运行 `git status`，确认没有未提交的改动。有就停下来告诉我。

## 任务

新建目录：`src/cesium/features/building-style/`。`meta.id` 与目录名相同，菜单和路由会自动出现。

标“已实测”的做法在当前版本里跑通过，直接用。标“未实测”的如果走不通，可以换做法，但要在回复里说明原因。
`legacy/` 里的旧代码只用来了解效果和取数据，不要复制它的写法。

- 分类：`tiles`。旧路由：`/unrealBloom`、`/dynamicWall`、`/edgeStage`。已实测。
- 用 `ctx.addTileset(createOsmBuildingsAsync())`，镜头照 `clip`。
- 用 `Cesium3DTileStyle` 按高度分三档上色，高度写成 `Number(${feature['cesium#estimatedHeight']})`。
- 泛光用 `scene.postProcessStages.bloom`，它是内置的，只能用 `ctx.set` 改 `enabled` 和 `uniforms`，不要新建或移除。
- 点击建筑，用 `getProperty` 读取名称和高度，通过 `ctx.report` 显示。没有的属性不显示。
- 参数：配色方案（选择）、泛光（开关）、泛光强度。

## 完成标准

- 三档颜色分明。
- 开关泛光画面有变化。
- 点击不同建筑读数不同。

## 检查和交付

1. 先单独检查：`npm run build && node scripts/smoke.mjs building-style`。
2. 再运行 `npm run check`，必须退出码为 0。失败就修功能代码，不要改 `scripts/`、`sceneCensus` 或已有的测试来让它通过。
3. 查看截图 `.smoke/building-style.png`，确认真的能看到效果。如果你看不了图片，就在回复里写“画面未确认”，由我来看。
4. 提交到当前分支，不要推送：`git add -A && git commit -m "feat(T02): 添加建筑分层设色"`。
5. 回复我：改了哪些文件，检查结果，每条完成标准是否满足，哪些没有验证，有没有偏离任务要求。

遇到没写清又会影响结果的问题，停下来问我，不要猜。
