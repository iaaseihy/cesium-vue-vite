# 视觉重做素材（崩溃恢复）

2026-12-29 那次会话在收尾阶段沙箱被销毁，`upgrade` 分支只留下了 08:18 的导出包。这里放的是从事件日志里恢复出来的、08:18 之后那轮"体积云 / 全球水体 / 自动植被 / UI"重做的产物。

## 已经接回主干的

- `src/cesium/features/clouds/`：真实云量图方案。`textures.ts` 加载 `public/textures/clouds/cover.webp`（4096×2048，用 NASA Blue Marble 带云图减不带云图得到）和 `noise.webp`（2048²细节噪声），`shader.ts` 负责体积积分与光照。
- `src/cesium/features/ocean/`：`WaveField.ts` 波场（相机坐标双精度取模，避免大坐标精度抖动），`shader.ts` 出光带、浪花和近景细波。
- `src/cesium/lib/`：`looks.ts`（统一的观感参数）、`loadBitmap.ts`、`beijingTime.ts`。
- `src/ui/FeatureList.vue` 等 UI 打磨。

`npx vue-tsc --noEmit`、`npx vitest run`、`npm run build` 均通过。

## 没有接回主干的

> 已过时：植被已用新的烘焙管线（`scripts/trees/`）重做并接回，`forest/` 只留作参考。界面仍未接回，见 T35。

`forest/` 四个模块（`Forest.ts`、`plant.ts`、`assets.ts`、`imagery.ts`、`shaders.ts`）是 ez-tree 烘焙真树的渲染器，缺两样东西才跑得起来：

1. 烘焙出来的树木网格与多角度贴图（`public/textures/forest/`、`public/models/trees/`），由 `scripts/bake-trees.mjs` 在浏览器里烘焙，约 25 分钟；
2. `src/lib/landCover.ts`（按地表覆盖类型决定种什么），当时还没写完。

所以 `src/cesium/features/forest/index.ts` 仍是 08:18 的单一树版本，这里的文件只作参考。

## 重新生成贴图

```bash
pip install numpy scipy pillow
python3 docs/upgrade/reference-polish/scripts/fetch_assets.py   # 下载 NASA Blue Marble 带云/不带云两张全球图
python3 docs/upgrade/reference-polish/scripts/cloudmap.py       # 相减得到云量图，输出 /tmp/shots/cover.png
python3 docs/upgrade/reference-polish/scripts/cloud_assets.py   # 生成 public/textures/clouds/{cover,noise}.webp
```

产物可复现：`cover.webp` 2537 KB（4096×2048），`noise.webp` 848 KB（2048×2048）。

其余脚本（`clouds_tune*.py`、`ocean*.py`、`polish*.py`、`ui.py`、`quality.py`）是当时用来批量替换源码的补丁脚本，只作改法参考，不要直接重跑。
