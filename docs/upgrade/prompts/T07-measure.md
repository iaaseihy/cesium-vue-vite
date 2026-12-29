# T07 测量

你在一个 Vue 3 + TypeScript 项目里工作，当前目录就是项目根目录，分支是 `upgrade`，不要动 `main`。只完成下面这一个任务，不要顺手改别的。

## 开始前

1. 完整阅读 `AGENTS.md`，里面的规则必须遵守。
2. 阅读参考功能：`src/cesium/features/terrain-cut/`。
3. 运行 `git status`，确认没有未提交的改动。有就停下来告诉我。

## 任务

新建目录：`src/cesium/features/measure/`。`meta.id` 与目录名相同，菜单和路由会自动出现。

标“已实测”的做法在当前版本里跑通过，直接用。标“未实测”的如果走不通，可以换做法，但要在回复里说明原因。
`legacy/` 里的旧代码只用来了解效果和取数据，不要复制它的写法。

- 分类：`analysis`。旧路由：`/measure`。未实测。
- 把 `src/cesium/tools/drawPolygon.ts` 里加点、撤销、清理的部分提成公共函数，再在同一目录写 `drawPath.ts`。改完要保证原有圈选测试通过。
- 距离：同时给出空间直线距离和沿地表的距离，沿地表距离用 `sampleTerrainMostDetailed` 加密采样。
- 面积：给出水平投影面积，用 `formatArea` 显示。
- 高差：两点的高度差和水平距离。
- 计算放 `src/lib/measure.ts`，写单元测试：赤道上经度相差 1 度约为 111.32 km。
- 按钮：测距离、测面积、测高差、清空。

## 完成标准

- 三种测量都有读数和标注。
- 重复测量不会叠加旧结果。
- Esc 可以取消。

## 检查和交付

1. 先单独检查：`npm run build && node scripts/smoke.mjs measure`。
2. 再运行 `npm run check`，必须退出码为 0。失败就修功能代码，不要改 `scripts/`、`sceneCensus` 或已有的测试来让它通过。
3. 查看截图 `.smoke/measure.png`，确认真的能看到效果。如果你看不了图片，就在回复里写“画面未确认”，由我来看。
4. 提交到当前分支，不要推送：`git add -A && git commit -m "feat(T07): 添加测量"`。
5. 回复我：改了哪些文件，检查结果，每条完成标准是否满足，哪些没有验证，有没有偏离任务要求。

遇到没写清又会影响结果的问题，停下来问我，不要猜。
