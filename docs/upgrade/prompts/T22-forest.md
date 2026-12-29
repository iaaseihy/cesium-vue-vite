# T22 自动植被收尾

你在一个 Vue 3 + TypeScript 项目里工作，当前目录就是项目根目录，分支是 `upgrade`，不要动 `main`。只完成下面这一个任务，不要顺手改别的。

## 开始前

1. 完整阅读 `AGENTS.md`，里面的规则必须遵守。
2. 运行 `git status`，确认没有未提交的改动。有就停下来告诉我。
3. 确认 `.env.local` 里有 `VITE_CESIUM_ION_TOKEN`，没有就停下来告诉我。

## 现状

主体已经完成：`plant.ts` 按影像颜色、坡度、海拔选位置和树种，`Forest.ts` 按距离分三级画（完整网格、简化网格、多角度贴图），`src/lib/landCover.ts` 是选树种的计算，有单元测试。树的网格和贴图由 `scripts/trees/bake.mjs` 生成。

截图里还有这些问题：

- 云杉和松树在几十米外看，叶子像枫叶，不像针叶。推测是简化网格把叶片抽掉五分之四又放大两倍多造成的。
- 整片树比周围山体亮，颜色偏青，像贴上去的。
- `shaders.ts` 可能超过 200 行，不符合 `AGENTS.md` 第 10 条。

## 任务

下面的数值是我的判断，**没有试过**。照着改，看截图再微调。

1. `scripts/trees/bake.js`：两处 `middle: [0, 5]` 改为 `[0, 2]`，三处 `middle: [1, 4]` 改为 `[1, 3]`。然后重新生成（约半分钟）：`npm i --no-save @dgreenheck/ez-tree@1.1.0 && node scripts/trees/bake.mjs`。`trees.bin` 不能超过 5 MB；超了就把完整网格里最密的树减少叶片。不要把 ez-tree 写进 `package.json`。
2. `shaders.ts` 的 `TREE_FRAGMENT`：`texture(u_leaves, v_st)` 改为 `texture(u_leaves, v_st, -1.0)`；`(1.0 + level * 0.28) < 0.45` 改为 `(1.0 + max(level - 1.0, 0.0) * 0.16) < 0.42`。
3. `shaders.ts` 的 `SHADE`：`direct * 3.1` 改为 `direct * 2.15`，`open * 1.05` 改为 `open * 0.80`，`through * 1.6` 改为 `through * 1.15`，`pow(color, vec3(2.2))` 后面乘 `vec3(1.08, 0.98, 0.78)`。
4. `Forest.ts`：`new Cartesian2(55, 240)` 改为 `(60, 170)`，抵消第 1 步增加的三角形。
5. `shaders.ts` 超过 200 行就拆成两个文件。

## 完成标准

- `forest-middle.png` 里针叶树和阔叶树一眼能分开。
- `forest-start.png` 里林地和旁边山体亮度接近。
- 松、阔叶、灌木三类都有，右侧面板的数量都大于 0。

## 检查和交付

1. 看画面：一个终端运行 `npm run dev`，另一个终端运行 `node scripts/shot.mjs forest docs/upgrade/shots/forest.json`，截图在 `.smoke/forest-*.png`。改之前先跑一次留作对比。
2. 单独检查：`npm run build && node scripts/smoke.mjs forest`。
3. 运行 `npm run check`，必须退出码为 0。失败就修功能代码，不要改 `scripts/smoke*.mjs`、`sceneCensus` 或已有的测试来让它通过。
4. 如果你看不了图片，就在回复里写“画面未确认”，由我来看。
5. 在 `docs/upgrade/TASKS.md` 里把 T22 打勾，然后提交，不要推送：`git add -A && git commit -m "feat(T22): 自动植被收尾"`。
6. 回复我：改了哪些文件，检查结果，每条完成标准是否满足，哪些没有验证，有没有偏离任务要求。

遇到没写清又会影响结果的问题，停下来问我，不要猜。
