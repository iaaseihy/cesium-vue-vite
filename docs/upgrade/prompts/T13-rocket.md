# T13 火箭发射

你在一个 Vue 3 + TypeScript 项目里工作，当前目录就是项目根目录，分支是 `upgrade`，不要动 `main`。只完成下面这一个任务，不要顺手改别的。

## 开始前

1. 完整阅读 `AGENTS.md`，里面的规则必须遵守。
2. 阅读参考功能：旧版植被加载模型的写法（运行 `git show 40b7247:src/cesium/features/forest/index.ts` 查看）。
3. 运行 `git status`，确认没有未提交的改动。有就停下来告诉我。

## 任务

新建目录：`src/cesium/features/rocket/`。`meta.id` 与目录名相同，菜单和路由会自动出现。

标“已实测”的做法在当前版本里跑通过，直接用。标“未实测”的如果走不通，可以换做法，但要在回复里说明原因。
`legacy/` 里的旧代码只用来了解效果和取数据，不要复制它的写法。

- 分类：`motion`。旧路由：`/rocket`。分级动作已实测。
- 模型：`legacy/public/static/glb/launchvehicle.glb`，复制到 `public/data/`。发射点为经度 104.200403、纬度 30.396231。
- 用 `Model.fromGltfAsync` 加载，等 `readyEvent` 之后再用 `setArticulationStage` 和 `applyArticulations`。
- 模型默认是横躺的，要通过 `Transforms.headingPitchRollToFixedFrame` 的俯仰角竖起来。
- 动作名和取值范围：`SRBs Separate` 0 至 10，`SRBs Drop` 0 至 -100，`BoosterFlames Size` 0 至 1，`Fairing Open` 0 至 45，`Fairing Separate` 0 至 -10，`InterstageAdapter MoveZ` 0 至 -150。完整顺序见旧文件 `rocketLaunch/rocket.vue` 第 275 行起。
- 整个过程写成“时间到各动作数值”的纯函数，放 `src/lib/` 并写单元测试，这样才能暂停和拖动进度。
- 参数：进度、播放速度。按钮：发射或暂停、重新开始。

## 完成标准

- 依次看到点火、助推器分离、整流罩打开、级间分离。
- 向回拖动进度时，画面能正确倒退。

## 检查和交付

1. 先单独检查：`npm run build && node scripts/smoke.mjs rocket`。
2. 再运行 `npm run check`，必须退出码为 0。失败就修功能代码，不要改 `scripts/`、`sceneCensus` 或已有的测试来让它通过。
3. 查看截图 `.smoke/rocket.png`，确认真的能看到效果。如果你看不了图片，就在回复里写“画面未确认”，由我来看。
4. 提交到当前分支，不要推送：`git add -A && git commit -m "feat(T13): 添加火箭发射"`。
5. 回复我：改了哪些文件，检查结果，每条完成标准是否满足，哪些没有验证，有没有偏离任务要求。

遇到没写清又会影响结果的问题，停下来问我，不要猜。
