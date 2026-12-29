# T15 楼层单体化

你在一个 Vue 3 + TypeScript 项目里工作，当前目录就是项目根目录，分支是 `upgrade`，不要动 `main`。只完成下面这一个任务，不要顺手改别的。

## 开始前

1. 完整阅读 `AGENTS.md`，里面的规则必须遵守。
2. 阅读参考功能：`src/cesium/features/clip/`、`src/cesium/features/light-wall/`。
3. 运行 `git status`，确认没有未提交的改动。有就停下来告诉我。

## 任务

新建目录：`src/cesium/features/floor-pick/`。`meta.id` 与目录名相同，菜单和路由会自动出现。

标“已实测”的做法在当前版本里跑通过，直接用。标“未实测”的如果走不通，可以换做法，但要在回复里说明原因。
`legacy/` 里的旧代码只用来了解效果和取数据，不要复制它的写法。

- 分类：`tiles`。旧路由：`/monomerSingle`、`/monomerWhole`、`/classification`。未实测。
- 旧页面用的倾斜摄影地址已失效（404），改用 `createOsmBuildingsAsync()`。
- 用户圈出一栋楼的轮廓，按楼层数生成多个 `ClassificationPrimitive`，`classificationType` 用 `ClassificationType.CESIUM_3D_TILE`，每层一个 `id`。默认先给一栋楼生成好。
- 鼠标移上去高亮该层，点击显示楼层号。
- 参数：楼层数、层高、底部高度。

## 完成标准

- 高亮只覆盖一层，不影响旁边的楼和地面。

## 检查和交付

1. 先单独检查：`npm run build && node scripts/smoke.mjs floor-pick`。
2. 再运行 `npm run check`，必须退出码为 0。失败就修功能代码，不要改 `scripts/`、`sceneCensus` 或已有的测试来让它通过。
3. 查看截图 `.smoke/floor-pick.png`，确认真的能看到效果。如果你看不了图片，就在回复里写“画面未确认”，由我来看。
4. 提交到当前分支，不要推送：`git add -A && git commit -m "feat(T15): 添加楼层单体化"`。
5. 回复我：改了哪些文件，检查结果，每条完成标准是否满足，哪些没有验证，有没有偏离任务要求。

遇到没写清又会影响结果的问题，停下来问我，不要猜。
