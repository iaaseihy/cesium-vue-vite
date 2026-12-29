# T17 全球风场

你在一个 Vue 3 + TypeScript 项目里工作，当前目录就是项目根目录，分支是 `main`。只完成下面这一个任务，不要顺手改别的。

## 开始前

1. 完整阅读 `AGENTS.md`，里面的规则必须遵守。
2. 阅读参考功能：`src/cesium/features/cluster/`。
3. 运行 `git status`，确认没有未提交的改动。有就停下来告诉我。

## 任务

新建目录：`src/cesium/features/wind/`。`meta.id` 与目录名相同，菜单和路由会自动出现。

标“已实测”的做法在当前版本里跑通过，直接用。标“未实测”的如果走不通，可以换做法，但要在回复里说明原因。
`legacy/` 里的旧代码只用来了解效果和取数据，不要复制它的写法。

- 分类：`data`。旧路由：`/windy2D`、`/windy3D`。代码草稿在 `docs/upgrade/drafts/wind`。
- 复制草稿到 `src/cesium/features/wind`，数据用 `legacy/src/components/views/cesium/canvasWindy2D/2017121300.json`，复制为 `public/data/wind/gfs.json`。
- 安装依赖：`npm i --save-exact cesium-wind-layer@0.10.1`。
- 已知问题：软件渲染下几乎看不到粒子，原因没有查清。**必须在有显卡的电脑上打开确认。**
- 如果显卡上也看不到，依次检查 `lineWidth`、`particleHeight`、`speedFactor`。仍然不行就停下来报告，不要合并。

## 完成标准

- 在有显卡的电脑上能看到流动的粒子，并附上截图。

## 检查和交付

1. 先单独检查：`npm run build && node scripts/smoke.mjs wind`。
2. 再运行 `npm run check`，必须退出码为 0。失败就修功能代码，不要改 `scripts/`、`sceneCensus` 或已有的测试来让它通过。
3. 查看截图 `.smoke/wind.png`，确认真的能看到效果。如果你看不了图片，就在回复里写“画面未确认”，由我来看。
4. 提交到当前分支，不要推送：`git add -A && git commit -m "feat(T17): 添加全球风场"`。
5. 回复我：改了哪些文件，检查结果，每条完成标准是否满足，哪些没有验证，有没有偏离任务要求。

遇到没写清又会影响结果的问题，停下来问我，不要猜。
