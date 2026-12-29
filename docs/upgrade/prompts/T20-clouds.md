# T20 体积云打磨

你在一个 Vue 3 + TypeScript 项目里工作，当前目录就是项目根目录，分支是 `upgrade`，不要动 `main`。只完成下面这一个任务，不要顺手改别的。

## 开始前

1. 完整阅读 `AGENTS.md`，里面的规则必须遵守。
2. 运行 `git status`，确认没有未提交的改动。有就停下来告诉我。
3. 确认 `.env.local` 里有 `VITE_CESIUM_ION_TOKEN`，没有就停下来告诉我。

## 现状

`textures.ts` 加载真实全球云量图 `cover.webp` 和三维噪声 `noise.webp`；`shader.ts` 的 `MARCH` 在半分辨率下步进，`COMPOSITE` 滤波后合成到画面；`index.ts` 传参数。先完整读完这三个文件。

截图里的问题：

- `clouds-below`（云下 700 米）：整片深灰，没有云块，只有横向糊开的条纹。这是最差的一张。
- `clouds-above`（1.4 万米）：云顶高度几乎一样，表面是均匀的小颗粒，像棉絮。
- `clouds-space`：云像一层白雾，边缘糊，看不出厚薄。

## 任务

一次只改一项，改完截图对比，没有变好就退回。

1. 云下：`MARCH` 里的 `sky` 只按高度取色，云底固定是最暗的一档。给云底加上地面反射的暖灰光，并按云量 `cover` 变化，薄处透亮、厚处偏暗。看清单朵云的轮廓后再调 `scatter` 的衰减。
2. 云顶高低：`densityAt` 里 `top` 只由 `cover` 决定，改为再混入低频噪声 `broad`，让有的云塔高、有的矮。
3. 颗粒感：`DETAIL_SIZE` 对应的细节侵蚀现在强度是 `0.38`，降低强度或加大尺寸，让大的团块先立起来。
4. 太空视角：加强 `relief` 的明暗，并给云量做一次对比度拉伸，让云缝更干净。

不要增加默认画质的步数。帧率不够时先降步数，再降 `textureScale`。

## 完成标准

- 云下能看出单独的云块和明暗，不是一整片灰。
- 云顶有明显高低差，没有均匀颗粒。
- 四个高度之间切换时云量一致，没有突然变多或变少。
- 在有显卡的电脑上帧率不低于修改前。看不了就写“帧率未确认”。

## 检查和交付

1. 看画面：一个终端运行 `npm run dev`，另一个终端运行 `node scripts/shot.mjs clouds docs/upgrade/shots/clouds.json`，截图在 `.smoke/clouds-*.png`。改之前先跑一次留作对比。
2. 单独检查：`npm run build && node scripts/smoke.mjs clouds`。
3. 运行 `npm run check`，必须退出码为 0。失败就修功能代码，不要改 `scripts/smoke*.mjs`、`sceneCensus` 或已有的测试来让它通过。
4. 如果你看不了图片，就在回复里写“画面未确认”，由我来看。
5. 在 `docs/upgrade/TASKS.md` 里把 T20 打勾，然后提交，不要推送：`git add -A && git commit -m "feat(T20): 体积云打磨"`。
6. 回复我：改了哪些文件，检查结果，每条完成标准是否满足，哪些没有验证，有没有偏离任务要求。

遇到没写清又会影响结果的问题，停下来问我，不要猜。
