# T23 模型压平

你在一个 Vue 3 + TypeScript 项目里工作，当前目录就是项目根目录，分支是 `upgrade`，不要动 `main`。只完成下面这一个任务，不要顺手改别的。

## 开始前

1. 完整阅读 `AGENTS.md`，里面的规则必须遵守。
2. 阅读要修改的功能：`src/cesium/features/flatten/`。
3. 运行 `git status`，确认没有未提交的改动。有就停下来告诉我。

## 任务

修改目录：`src/cesium/features/flatten/`。

重点是画面效果，不要破坏现有的参数和功能。

- 支持多个区域，可以逐个删除。先读 `src/cesium/features/flatten/flattenTileset.ts`，了解现在如何把多边形传给着色器。
- 用真实的倾斜摄影数据测试。**数据需要项目所有者提供**，没有数据时只做多区域部分，并在提交说明里写明没测过倾斜摄影。

## 完成标准

- 至少三个区域同时生效。
- 删除其中一个不影响其他区域。

## 检查和交付

1. 先单独检查：`npm run build && node scripts/smoke.mjs flatten`。
2. 再运行 `npm run check`，必须退出码为 0。失败就修功能代码，不要改 `scripts/`、`sceneCensus` 或已有的测试来让它通过。
3. 查看截图 `.smoke/flatten.png`，确认真的能看到效果。如果你看不了图片，就在回复里写“画面未确认”，由我来看。
4. 提交到当前分支，不要推送：`git add -A && git commit -m "feat(T23): 改进模型压平"`。
5. 回复我：改了哪些文件，检查结果，每条完成标准是否满足，哪些没有验证，有没有偏离任务要求。

遇到没写清又会影响结果的问题，停下来问我，不要猜。
