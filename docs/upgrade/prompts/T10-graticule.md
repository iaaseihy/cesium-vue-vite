# T10 经纬网和 WMS 图层

你在一个 Vue 3 + TypeScript 项目里工作，当前目录就是项目根目录，分支是 `upgrade`，不要动 `main`。只完成下面这一个任务，不要顺手改别的。

## 开始前

1. 完整阅读 `AGENTS.md`，里面的规则必须遵守。
2. 阅读参考功能：`src/cesium/features/compare/`。
3. 运行 `git status`，确认没有未提交的改动。有就停下来告诉我。

## 任务

新建目录：`src/cesium/features/graticule/`、`src/cesium/features/wms/`。`meta.id` 与目录名相同，菜单和路由会自动出现。

标“已实测”的做法在当前版本里跑通过，直接用。标“未实测”的如果走不通，可以换做法，但要在回复里说明原因。
`legacy/` 里的旧代码只用来了解效果和取数据，不要复制它的写法。

- 分类：`data`。旧路由：`/markGrid`、`/wmsLayer`。WMS 服务已确认能访问，两个功能本身未实测。
- `graticule`：按视高选择间隔（30、10、5、1、0.5 度），画经纬线和度数标注。选择间隔的函数放 `src/lib/` 并写单元测试。视高变化不改变间隔时，不要重建。
- `wms`：用 `WebMapServiceImageryProvider`，地址 `https://ows.terrestris.de/osm/service`，图层 `TOPO-WMS`，版权写 `© OpenStreetMap contributors`。参数：不透明度。

## 完成标准

- 放大缩小时经纬网疏密合适，标注不重叠。
- WMS 图层与底图位置对齐。

## 检查和交付

1. 先单独检查：`npm run build && node scripts/smoke.mjs graticule wms`。
2. 再运行 `npm run check`，必须退出码为 0。失败就修功能代码，不要改 `scripts/`、`sceneCensus` 或已有的测试来让它通过。
3. 查看截图 `.smoke/graticule.png`、`.smoke/wms.png`，确认真的能看到效果。如果你看不了图片，就在回复里写“画面未确认”，由我来看。
4. 提交到当前分支，不要推送：`git add -A && git commit -m "feat(T10): 添加经纬网和 WMS 图层"`。
5. 回复我：改了哪些文件，检查结果，每条完成标准是否满足，哪些没有验证，有没有偏离任务要求。

遇到没写清又会影响结果的问题，停下来问我，不要猜。
