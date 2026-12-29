# T11 漫游

你在一个 Vue 3 + TypeScript 项目里工作，当前目录就是项目根目录，分支是 `upgrade`，不要动 `main`。只完成下面这一个任务，不要顺手改别的。

## 开始前

1. 完整阅读 `AGENTS.md`，里面的规则必须遵守。
2. 阅读参考功能：旧版植被加载模型的写法（运行 `git show 40b7247:src/cesium/features/forest/index.ts` 查看）。
3. 运行 `git status`，确认没有未提交的改动。有就停下来告诉我。

## 任务

新建目录：`src/cesium/features/roam/`。`meta.id` 与目录名相同，菜单和路由会自动出现。

标“已实测”的做法在当前版本里跑通过，直接用。标“未实测”的如果走不通，可以换做法，但要在回复里说明原因。
`legacy/` 里的旧代码只用来了解效果和取数据，不要复制它的写法。

- 分类：`motion`。旧路由：`/fppRoaming`、`/roaming2`。未实测。
- 模型用 `legacy/public/static/gltf/CesiumMilkTruck.glb`，路线用 `legacy/public/static/geojson/waterRoad.geojson` 的第一条线，都复制到 `public/data/`。
- 不要用旧的 `Cesium_Air.glb`，它是 glTF 1.0，新版 Cesium 不再完整支持。
- 路线用 `SampledPositionProperty` 和 `VelocityOrientationProperty`，贴地行驶。
- 视角：自由、跟随、第一人称。跟随用 `ctx.set(viewer, 'trackedEntity', 实体)`；第一人称每帧设置相机，并用 `ctx.set` 关闭 `scene.screenSpaceCameraController.enableInputs`。
- 参数：视角、速度。按钮：播放或暂停、从头开始。

## 完成标准

- 三种视角都能切换。
- 车头朝向前进方向。
- 退出后鼠标可以正常操作地球。

## 检查和交付

1. 先单独检查：`npm run build && node scripts/smoke.mjs roam`。
2. 再运行 `npm run check`，必须退出码为 0。失败就修功能代码，不要改 `scripts/`、`sceneCensus` 或已有的测试来让它通过。
3. 查看截图 `.smoke/roam.png`，确认真的能看到效果。如果你看不了图片，就在回复里写“画面未确认”，由我来看。
4. 提交到当前分支，不要推送：`git add -A && git commit -m "feat(T11): 添加漫游"`。
5. 回复我：改了哪些文件，检查结果，每条完成标准是否满足，哪些没有验证，有没有偏离任务要求。

遇到没写清又会影响结果的问题，停下来问我，不要猜。
