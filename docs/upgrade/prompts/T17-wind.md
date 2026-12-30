# T17 全球风场

> 已完成。原因见 `AGENTS.md`“容易出错的地方”，最后采用下面第 4 步的做法，草稿 `drafts/wind` 已删除。

你在一个 Vue 3 + TypeScript 项目里工作，当前目录就是项目根目录，分支是 `upgrade`，不要动 `main`。只完成下面这一个任务，不要顺手改别的。

## 开始前

1. 完整阅读 `AGENTS.md`，里面的规则必须遵守。
2. 运行 `git status`，确认没有未提交的改动。有就停下来告诉我。
3. 确认 `.env.local` 里有 `VITE_CESIUM_ION_TOKEN`，没有就停下来告诉我。

## 现状

草稿在 `docs/upgrade/drafts/wind`，用 `cesium-wind-layer` 画粒子，画面上几乎看不到。**原因没有查清**，也没有在显卡上试过。

## 任务

新建 `src/cesium/features/wind/`，分类 `data`。旧路由是 `/windy2D`、`/windy3D`。

1. 把 `legacy/src/components/views/cesium/canvasWindy2D/2017121300.json` 复制为 `public/data/wind/gfs.json`，超过 5 MB 就只保留 `header.nx`、`header.ny` 和 `data`，数值保留一位小数。
2. 复制草稿，安装依赖 `npm i --save-exact cesium-wind-layer@0.10.1`（这个任务允许新增它）。
3. 在有显卡的电脑上打开。看不到就依次试：`lineWidth` 调到 `{ min: 3, max: 6 }`；`particleHeight` 调到 100000；关掉 `scene.globe.depthTestAgainstTerrain`（用 `ctx.set`）；`speedFactor` 调到 5。记录每一步的结果。
4. 仍然看不到就卸载这个依赖，自己实现：4000 个粒子，每个保留最近 12 个位置，用一个 `Primitive` 画线，每 50 毫秒按风速推进一次，存活 5 秒后随机重生。经纬度推进和双线性取风速放 `src/lib/wind.ts` 并写单元测试。
5. 两种做法都不行就停下来，写清每一步看到了什么，不要合并。

发现原因后，写进 `AGENTS.md` 的“容易出错的地方”。

## 完成标准

- 在有显卡的电脑上能看到流动的粒子，并附上截图。
- 退出功能后没有残留，`npm run check` 通过。

## 检查和交付

1. 单独检查：`npm run build && node scripts/smoke.mjs wind`。
2. 查看截图 `.smoke/wind.png`。
3. 运行 `npm run check`，必须退出码为 0。失败就修功能代码，不要改 `scripts/smoke*.mjs`、`sceneCensus` 或已有的测试来让它通过。
4. 如果你看不了图片，就在回复里写“画面未确认”，由我来看。
5. 在 `docs/upgrade/TASKS.md` 里把 T17 打勾，然后提交，不要推送：`git add -A && git commit -m "feat(T17): 全球风场"`。
6. 回复我：改了哪些文件，检查结果，每条完成标准是否满足，哪些没有验证，有没有偏离任务要求。

遇到没写清又会影响结果的问题，停下来问我，不要猜。
