# T19 矢量瓦片

你在一个 Vue 3 + TypeScript 项目里工作，当前目录就是项目根目录，分支是 `upgrade`，不要动 `main`。只完成下面这一个任务，不要顺手改别的。

## 开始前

1. 完整阅读 `AGENTS.md`，里面的规则必须遵守。
2. 阅读参考功能：`src/cesium/features/cluster/`。
3. 运行 `git status`，确认没有未提交的改动。有就停下来告诉我。

## 任务

新建目录：`src/cesium/features/vector-tiles/`。`meta.id` 与目录名相同，菜单和路由会自动出现。

标“已实测”的做法在当前版本里跑通过，直接用。标“未实测”的如果走不通，可以换做法，但要在回复里说明原因。
`legacy/` 里的旧代码只用来了解效果和取数据，不要复制它的写法。

- 分类：`data`。已实测。
- 用 `MVTDataProvider.fromUrl`，地址 `https://demotiles.maplibre.org/tiles/{z}/{x}/{y}.pbf`，`minZoom` 0，`maxZoom` 5。它是 MapLibre 的演示服务，只用于演示。
- 用 `ctx.addPrimitive` 加入场景。颜色通过 `provider.tileset.style` 设置，图层通过 `provider.featureLayers.getByName` 显示或隐藏。
- 图层随瓦片加载才出现，要监听 `featureLayers.layerAdded`，对新图层应用当前的开关状态。
- 已知问题：填充半透明时，瓦片重叠处会有一条亮带。先把国家面设为不透明；如果仍有亮带，在提交说明里写明。
- 参数：颜色、显示国家、显示经纬线。

## 完成标准

- 改颜色立即生效。
- 关闭的图层在继续缩放后不会重新出现。

## 检查和交付

1. 先单独检查：`npm run build && node scripts/smoke.mjs vector-tiles`。
2. 再运行 `npm run check`，必须退出码为 0。失败就修功能代码，不要改 `scripts/`、`sceneCensus` 或已有的测试来让它通过。
3. 查看截图 `.smoke/vector-tiles.png`，确认真的能看到效果。如果你看不了图片，就在回复里写“画面未确认”，由我来看。
4. 提交到当前分支，不要推送：`git add -A && git commit -m "feat(T19): 添加矢量瓦片"`。
5. 回复我：改了哪些文件，检查结果，每条完成标准是否满足，哪些没有验证，有没有偏离任务要求。

遇到没写清又会影响结果的问题，停下来问我，不要猜。
