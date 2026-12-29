# 旧路由去向

旧项目共 49 个路由。“已有”表示新工程里已经实现，“T02”等编号对应 [TASKS.md](TASKS.md) 里的任务。

## 迁移

| 旧路由 | 旧功能 | 新功能 | 状态 |
|---|---|---|---|
| `/view` | 默认地球 | 首页 | 已有 |
| `/cesiumContainer` | 可视域、等高线 | `viewshed`、`terrain-analysis` | T09，等高线已有 |
| `/heatmap2d` | 平面热力图 | `heatmap` | T04 |
| `/heatmap2d2` | 平面热力图的另一种写法 | `heatmap` | T04 |
| `/heatmap3d` | 立体热力图、雨量插值 | `heatmap` | T04，雨量插值不迁移 |
| `/threeHeatmap` | Three.js 热力图，已报错 | `heat-surface` | T30 |
| `/dynamicCircle` | 圆形扩散、雷达扫描 | `ripple` | 已有 |
| `/radarscan` | 雷达扫描 | `ripple` | 已有 |
| `/classification` | 单栋楼信息 | `floor-pick` | T15 |
| `/monomerSingle` | 分层单体化 | `floor-pick` | T15 |
| `/monomerWhole` | 整栋单体化 | `floor-pick` | T15 |
| `/modelSeprate` | 楼层拆解 | `floor-explode` | T14 |
| `/clipModel` | 模型裁剪 | `clip` | 已有 |
| `/busRoutes` | 公交轨迹 | `bus-replay` | T12 |
| `/fppRoaming` | 第三人称漫游 | `roam` | T11 |
| `/roaming2` | 路径漫游、飞行控制 | `roam` | T11 |
| `/rocket` | 火箭发射 | `rocket` | T13 |
| `/wmsLayer` | WMS 图层、标签 | `wms` | T10 |
| `/trackMatte` | 飞线、遮罩、水流线 | `arc-lines`、`region-mask`、`road-flow` | T05、T06，飞线已有 |
| `/trailLineFlyPath` | 轨迹流光线 | `arc-lines` | 已有 |
| `/cloud` | 云、雪、压平 | `clouds`、`weather`、`flatten` | T16，云和压平已有 |
| `/dynamicWall` | 泛光墙、白模变色 | `light-wall`、`building-style` | T02，泛光墙已有 |
| `/unrealBloom` | 白模泛光、描边 | `building-style` | T02 |
| `/edgeStage` | 描边 | `building-style` | T02，用建筑自带的轮廓线代替 |
| `/multiView` | 分屏 | `compare` | 已有，改为卷帘对比 |
| `/texture3D` | 体渲染 | `volume` | 已有 |
| `/subMerged` | 淹没分析、水面 | `flood`、`ocean` | T08，水面已有 |
| `/measure` | 测量 | `measure` | T07 |
| `/darkMap` | 暗色底图 | `basemap` | T03 |
| `/markGrid` | 经纬网 | `graticule` | T10 |
| `/windy2D` | 二维风场 | `wind` | T17 |
| `/windy3D` | 三维风场 | `wind` | T17 |
| `/pointCluster` | 点聚合 | `cluster` | 已有 |
| `/primitiveCluster` | 点聚合的另一种写法 | `cluster` | 已有 |
| `/cesiumRoad` | 道路穿梭线 | `road-flow` | T05 |
| `/` | 登录 | `account` | 已有，演示模式 |
| `/register` | 注册 | `account` | 已有，演示模式 |
| `/home` | 数据大屏 | `dashboard` | T31 |
| `/animationgroup` | Three.js 动画组 | `animation-group` | T27 |
| `/roaming` | Three.js 路线漫游 | `walk-roam` | T29 |
| `/fireFence` | Three.js 火焰围栏 | `fire-fence` | T26 |
| `/eldenRing` | Three.js 老头环 | `elden-ring` | T25 |
| `/animationbinding` | Three.js 动画绑定 | `model-action` | T28 |
| `/timeTunnel` | Three.js 时光隧道 | `time-tunnel` | 已有 |
| `/dam` | 闸坝数字孪生 | `dam-twin` | T33，监控视频不迁移 |
| `/qrcodeScan` | 扫码入口 | `qrcode` | T32 |
| `/scan` | 扫码 | `qrcode` | T32 |

## 不迁移

| 旧路由 | 旧功能 | 原因 |
|---|---|---|
| `/modifyRegion` | 只加载了天地图底图 | 没有独立的功能 |
| `/vFor` | 列表渲染练习 | 不是一个功能 |
