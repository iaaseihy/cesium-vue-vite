# T14 楼层拆解

你在一个 Vue 3 + TypeScript 项目里工作，当前目录就是项目根目录，分支是 `upgrade`，不要动 `main`。只完成下面这一个任务，不要顺手改别的。

## 开始前

1. 完整阅读 `AGENTS.md`，里面的规则必须遵守。
2. 阅读参考功能：旧版植被加载模型的写法（运行 `git show 40b7247:src/cesium/features/forest/index.ts` 查看）。
3. 运行 `git status`，确认没有未提交的改动。有就停下来告诉我。

## 任务

新建目录：`src/cesium/features/floor-explode/`。`meta.id` 与目录名相同，菜单和路由会自动出现。

标“已实测”的做法在当前版本里跑通过，直接用。标“未实测”的如果走不通，可以换做法，但要在回复里说明原因。
`legacy/` 里的旧代码只用来了解效果和取数据，不要复制它的写法。

- 分类：`tiles`。旧路由：`/modelSeprate`。未实测。
- 模型：`legacy/public/floor.glb` 六层加 `legacy/public/top.glb` 一个顶，层高 3 米，位置为经度 115.914559、纬度 28.665193，底部高度取地形采样值。
- 参数：展开距离、只看某层（全部、一层至六层、顶层）。展开时平滑过渡。

## 完成标准

- 展开和合并没有跳动。
- 单独显示某层时，其他层隐藏。

## 检查和交付

1. 先单独检查：`npm run build && node scripts/smoke.mjs floor-explode`。
2. 再运行 `npm run check`，必须退出码为 0。失败就修功能代码，不要改 `scripts/`、`sceneCensus` 或已有的测试来让它通过。
3. 查看截图 `.smoke/floor-explode.png`，确认真的能看到效果。如果你看不了图片，就在回复里写“画面未确认”，由我来看。
4. 提交到当前分支，不要推送：`git add -A && git commit -m "feat(T14): 添加楼层拆解"`。
5. 回复我：改了哪些文件，检查结果，每条完成标准是否满足，哪些没有验证，有没有偏离任务要求。

遇到没写清又会影响结果的问题，停下来问我，不要猜。
