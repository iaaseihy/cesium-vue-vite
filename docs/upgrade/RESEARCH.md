# 新功能选型 · 2026-12-31

## 1. GPM DPR 降水体（本轮选用）

- **已读**：[项目说明](https://github.com/satoshi7190/gpm-dpr-3d/blob/HEAD/README.md)、[场景组织](https://github.com/satoshi7190/gpm-dpr-3d/blob/HEAD/app/README.md)、[轨道数据转换](https://github.com/satoshi7190/gpm-dpr-3d/blob/HEAD/python/scripts/gpm_orbit_to_voxels.py)。转换器把扫描线、波束、高度门投到规则网格，Zarr 维度为 `[tile, height, latitude, longitude]`；每块内经度最快，原始值为小端 float32，缺测为 -1。分辨率、范围和时次另存，降水率 `precipRate` 与反射率 `zFactorFinal` 不能混用。
- **能做什么**：以单块反射率（dBZ）先实现强度过滤、顶部剖切和体积混色。保留 `[z,y,x]` 顺序，上传前把有效值量化为 R8，零保留给无回波。复用 `src/cesium/features/volume/index.ts` 的立方体射线求交、深度截止和 GPU 释放，不引入另一个画布或 Zarr 依赖。
- **预计改动**：抽公共渲染器，新增 `radar`、转换和测试，约 150–220 行新代码。用可重复的合成对流单体演示，不宣称是实测或实时天气。真实观测数据不属于上游 MIT 源码许可，接入前另核 [数据条款](https://github.com/satoshi7190/gpm-dpr-3d/blob/HEAD/DATA_SOURCES.md)，还需离线解压、拼块和地理配准。

## 2. Melbourne Now 数字城市

- **已读**：[melb.now](https://melb.now/) 的公开 `index.html`、城市说明和数据署名。入口分别列出 `city`、`terrain-0.bin`、`metro.json`、`tram.json`、`tracker.json` 等资源。测绘建筑和地形是底景，交通线路、车辆及选中跟随是另一层。站点列有 OSM、Vicmap、Geoscience Australia、Transport Victoria 等不同来源，不能把整站视为同一许可的数据包。
- **能做什么**：沿用 `src/cesium/features/clip/index.ts` 的 OSM 白模和 `src/cesium/features/cluster/index.ts` 的拾取方式，叠加有授权的站点和时刻表，点车跟随。仅参考表现和数据分层，不下载整站模型。
- **预计改动**：白模、路线和离线回放约 3–5 个文件、200–350 行；实时车辆另需数据授权、缓存及服务端更新，未纳入本轮。

## 3. 青城山角色贴地漫游

- **资料边界**：按《Cesium + WebGPU，我把林克带到了青城山》标题检索，未取得可核实的微信原文或源码。以下是基于本仓库的备选设计，不是对文章实现的复述。
- **参考文件与能做什么**：`legacy/src/components/views/cesium/fppRoaming/FPPRoming.vue` 的 `onTick`、`camera.lookAt` 和视角释放；`src/cesium/features/terrain-cut/index.ts` 的地形采样。先在局部东、北、天坐标系积分行走速度，用 `globe.getHeight` 获取已加载地形高程；停步后异步精采并平滑校正，丢弃过期结果。相机跟随与角色朝向分离，退出恢复输入。用自有或授权模型。
- **预计改动**：先做 `fpp-roaming` 输入、地形跟随和镜头，约 250–400 行；角色动画和独立 WebGPU 渲染路径另估。需要原文链接方可进一步核对。
