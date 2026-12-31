# 新功能选型 · 2026-12-31

第二批已落地的实现与选型有以下区别，实测见[验收表](REVIEW.md#第二批新增功能)：

| 来源方向 | 实际实现 | 不包含 |
|---|---|---|
| Melbourne Now 交通层 | `city-transit` 用武汉旧工程的历史数据，`scripts/prepare-transit.mjs` 只导出线路、时间和纠偏坐标。 | 墨尔本模型、实时交通 API |
| GISBuddy 林间漫游 | `walker/hiker.ts` 使用独立 WebGPU 绘制层和原创角色，复用 Cesium 视图、投影及 `groundWalk.ts` 的地形采样。无适配器时使用 Xbot。 | 原作者的完整河谷场景、跨画布深度互遮 |
| Mind3D 水流 | `fluid/shaders.ts` 根据相邻四格水面高差计算通量，每条边最多输出本格水深的 24%，双缓冲迭代。 | 实测入流、速度场标定及工程水动力预测 |
| GitHub 空间分析示例 | `sightline.ts` 使用 ECEF 弦和采样剖面求首个遮挡及净空。 | 建筑遮挡和整片扇形可视域 |

## 1. GPM DPR 降水体（本轮选用）

- **已读**：[项目说明](https://github.com/satoshi7190/gpm-dpr-3d/blob/HEAD/README.md)、[场景组织](https://github.com/satoshi7190/gpm-dpr-3d/blob/HEAD/app/README.md)、[轨道数据转换](https://github.com/satoshi7190/gpm-dpr-3d/blob/HEAD/python/scripts/gpm_orbit_to_voxels.py)。转换器把扫描线、波束、高度门投到规则网格，Zarr 维度为 `[tile, height, latitude, longitude]`；每块内经度最快，原始值为小端 float32，缺测为 -1。分辨率、范围和时次另存，降水率 `precipRate` 与反射率 `zFactorFinal` 不能混用。
- **能做什么**：以单块反射率（dBZ）先实现强度过滤、顶部剖切和体积混色。保留 `[z,y,x]` 顺序，上传前把有效值量化为 R8，零保留给无回波。复用 `src/cesium/features/volume/index.ts` 的立方体射线求交、深度截止和 GPU 释放，不引入另一个画布或 Zarr 依赖。
- **预计改动**：抽公共渲染器，新增 `radar`、转换和测试，约 150–220 行新代码。用可重复的合成对流单体演示，不宣称是实测或实时天气。真实观测数据不属于上游 MIT 源码许可，接入前另核 [数据条款](https://github.com/satoshi7190/gpm-dpr-3d/blob/HEAD/DATA_SOURCES.md)，还需离线解压、拼块和地理配准。

## 2. Melbourne Now 数字城市

- **已读**：[melb.now](https://melb.now/) 的公开 `index.html`、城市说明和数据署名。入口分别列出 `city`、`terrain-0.bin`、`metro.json`、`tram.json`、`tracker.json` 等资源。测绘建筑和地形是底景，交通线路、车辆及选中跟随是另一层。站点列有 OSM、Vicmap、Geoscience Australia、Transport Victoria 等不同来源，不能把整站视为同一许可的数据包。
- **能做什么**：沿用 `src/cesium/features/clip/index.ts` 的 OSM 白模和 `src/cesium/features/cluster/index.ts` 的拾取方式，叠加有授权的站点和时刻表，点车跟随。仅参考表现和数据分层，不下载整站模型。
- **预计改动**：白模、路线和离线回放约 3–5 个文件、200–350 行；实时车辆另需数据授权、缓存及服务端更新，未纳入本轮。

## 3. 青城山角色贴地漫游

- **已读**：GISBuddy [《Cesium + WebGPU，我把林克带到了青城山》](https://mp.weixin.qq.com/s/haQ4DuB5vtidOSUggUBkQg) 第 01–04 节。文章描述共用相机、米制局部坐标、河道局部加密、汇流口共享纹理坐标、参数化村落和贴地跟随。原工程需向作者另行获取；不复刻人物、美术或整段场景。
- **实现方向**：参考 `legacy/src/components/views/cesium/fppRoaming/FPPRoming.vue` 的相机跟随和 `src/cesium/features/terrain-cut/index.ts` 的采样。先做可键盘控制的第一人称，再用仓库自带的 Xbot 做第三人称，WebGPU 提供近景效果，降级仍可行走。约 3–5 个文件、250–400 行。

## 4. Mind3D 水利仿真

- **已读**：[Mind3D 官网](https://mind3d.cn/) 水利和低空专题、[GPU 流体模拟](https://mind3d.cn/images/benefit-gpu-fluid.html) 及该页提供的 `benefit-gpu-fluid-sandcastle-url.txt`。只按文本查看 Sandcastle 中的 `WaterFluid`、`CustomPrimitive`、高度图与 `ComputeCommand` 各阶段，未运行外部脚本。官网介绍与公众号文章不是同一来源。
- **实现方向**：在 `fluid` 用本地地形高度图、可移动水源、相邻格通量和交替读写的 GPU 纹理，展示水流绕过山脊。与仅按水位比较的 `flood` 区分；不是工程预测工具。约 2–4 个文件、180–320 行。不导入商业引擎或整段复制示例。

## 5. GitHub 定向检索

- 按 `cesium examples` 检索并筛选公开项目，并非全网穷举。已阅读 [Cesium-Examples](https://github.com/jiawanlong/Cesium-Examples) 的 `README.md` 空间分析目录，选用地形剖面与通视分析方向：复用 `measure` 的地表加密，按视线与高程差标明首个遮挡位置和净空，预计 120–180 行。
- [cesium-threejs-experiment](https://github.com/CesiumGS/cesium-threejs-experiment) 的 `README.md` 介绍跨引擎组合画面；这里保持一个共享 Viewer，不另建 Three 渲染器。[cesium-workshop](https://github.com/CesiumGS/cesium-workshop) 已弃用，[three-cesium-examples](https://github.com/z2586300277/three-cesium-examples) 也已宣布迁移，均未直接引入依赖或资产。
