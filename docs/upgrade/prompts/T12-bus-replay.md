# T12 公交回放

你在一个 Vue 3 + TypeScript 项目里工作，当前目录就是项目根目录，分支是 `upgrade`，不要动 `main`。只完成下面这一个任务，不要顺手改别的。

## 开始前

1. 完整阅读 `AGENTS.md`，里面的规则必须遵守。
2. 阅读参考功能：`src/cesium/features/cluster/`。
3. 运行 `git status`，确认没有未提交的改动。有就停下来告诉我。

## 任务

新建目录：`src/cesium/features/bus-replay/`。`meta.id` 与目录名相同，菜单和路由会自动出现。

标“已实测”的做法在当前版本里跑通过，直接用。标“未实测”的如果走不通，可以换做法，但要在回复里说明原因。
`legacy/` 里的旧代码只用来了解效果和取数据，不要复制它的写法。

- 分类：`motion`。旧路由：`/busRoutes`。未实测。
- 数据：`legacy/src/components/views/cesium/multiRoutesPlay/bus.json`。18 辆车共 4,210 个点，时间为 2017-08-01 06:22 至 08:58（北京时间），坐标是百度坐标系。
- 写一个一次性脚本，转成 WGS84，只保留时间、经度、纬度，存为 `public/data/bus.json`。
- 坐标转换参考同目录的 `coorTransform.js`，改写到 `src/lib/coords.ts`。单元测试：WGS84 转 GCJ02 再转回来，误差小于 5 米。
- 时钟的 `startTime`、`stopTime`、`currentTime`、`clockRange`、`multiplier`、`shouldAnimate` 都用 `ctx.set`，并按这个顺序设置。
- 参数：倍速、显示轨迹（开关）。读数：当前时间、运行中的车辆数。点击车辆后跟随。

## 完成标准

- 车辆在道路上，没有整体偏移。
- 倍速变化立即生效。
- 退出后时钟恢复。

## 检查和交付

1. 先单独检查：`npm run build && node scripts/smoke.mjs bus-replay`。
2. 再运行 `npm run check`，必须退出码为 0。失败就修功能代码，不要改 `scripts/`、`sceneCensus` 或已有的测试来让它通过。
3. 查看截图 `.smoke/bus-replay.png`，确认真的能看到效果。如果你看不了图片，就在回复里写“画面未确认”，由我来看。
4. 提交到当前分支，不要推送：`git add -A && git commit -m "feat(T12): 添加公交回放"`。
5. 回复我：改了哪些文件，检查结果，每条完成标准是否满足，哪些没有验证，有没有偏离任务要求。

遇到没写清又会影响结果的问题，停下来问我，不要猜。
