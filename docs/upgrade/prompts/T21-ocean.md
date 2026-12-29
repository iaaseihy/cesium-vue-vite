# T21 全球水体打磨

你在一个 Vue 3 + TypeScript 项目里工作，当前目录就是项目根目录，分支是 `upgrade`，不要动 `main`。只完成下面这一个任务，不要顺手改别的。

## 开始前

1. 完整阅读 `AGENTS.md`，里面的规则必须遵守。
2. 运行 `git status`，确认没有未提交的改动。有就停下来告诉我。
3. 确认 `.env.local` 里有 `VITE_CESIUM_ION_TOKEN`，没有就停下来告诉我。

## 现状

`WaveField.ts` 每帧在 GPU 上算三张波面贴图（边长 487、83、13.7 米），`shader.ts` 里的 `WATER` 算反射、透光、太阳光带和浪花。先完整读完。没有 ion token 时没有地形，海面会几乎全黑，这不是代码问题。

截图里的问题：

- `ocean-start`、`ocean-low`：光带中间一大片纯白，没有层次。
- `ocean-middle`（220 米）：波纹是规则的斜向交叉纹，看得出人工痕迹。
- `ocean-high`（5000 米）：光带右侧边界太直太硬。
- 默认风速 8 m/s 下几乎看不到浪花。

## 任务

一次只改一项，改完截图对比，没有变好就退回。

1. 光带：`color` 里 `1.0 - exp(-glint * 2.4)` 太快到顶。降低系数，把超出部分压到太阳的颜色上，让光带边缘是金色、只有最亮的碎光接近白色。
2. 规则纹：给三级波面各用不同的朝向，采样前旋转坐标，坡度结果要转回来，否则光照会错。远处再减弱最细一级。
3. 光带边界：远处的粗糙度 `variance` 随距离略微增大，并用 `gust` 打散边缘。
4. 浪花：`setWind` 里的 `this.foam` 是出现门槛，适当降低，让 8 m/s 时浪尖有少量白沫，15 m/s 以上成片。
5. 岸边：`water` 由 `waterMask` 决定，边界是硬的。加宽过渡，并在过渡带加一层浅色泡沫。在 `docs/upgrade/shots/ocean.json` 里补一个海岸机位来检查。

不做真实的海面起伏，除非我要求。

## 完成标准

- 光带里能看出波纹，纯白的面积明显减少。
- 视高 220 米和 5000 米都看不出规则的重复。
- 岸边没有硬边。

## 检查和交付

1. 看画面：一个终端运行 `npm run dev`，另一个终端运行 `node scripts/shot.mjs ocean docs/upgrade/shots/ocean.json`，截图在 `.smoke/ocean-*.png`。改之前先跑一次留作对比。
2. 单独检查：`npm run build && node scripts/smoke.mjs ocean`。
3. 运行 `npm run check`，必须退出码为 0。失败就修功能代码，不要改 `scripts/smoke*.mjs`、`sceneCensus` 或已有的测试来让它通过。
4. 如果你看不了图片，就在回复里写“画面未确认”，由我来看。
5. 在 `docs/upgrade/TASKS.md` 里把 T21 打勾，然后提交，不要推送：`git add -A && git commit -m "feat(T21): 全球水体打磨"`。
6. 回复我：改了哪些文件，检查结果，每条完成标准是否满足，哪些没有验证，有没有偏离任务要求。

遇到没写清又会影响结果的问题，停下来问我，不要猜。
