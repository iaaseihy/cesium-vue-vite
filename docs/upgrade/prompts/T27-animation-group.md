# T27 动画组

你在一个 Vue 3 + TypeScript 项目里工作，当前目录就是项目根目录，分支是 `upgrade`，不要动 `main`。只完成下面这一个任务，不要顺手改别的。

## 开始前

1. 完整阅读 `AGENTS.md`，里面的规则必须遵守。
2. 阅读参考功能：`src/three/features/time-tunnel/`。
3. 运行 `git status`，确认没有未提交的改动。有就停下来告诉我。

## 任务

新建目录：`src/three/features/animation-group/`。`meta.id` 与目录名相同，菜单和路由会自动出现。

标“已实测”的做法在当前版本里跑通过，直接用。标“未实测”的如果走不通，可以换做法，但要在回复里说明原因。
`legacy/` 里的旧代码只用来了解效果和取数据，不要复制它的写法。

- 块：Three.js。分类：`animation`。旧路由：`/animationgroup`。未实测。
- 用 `AnimationObjectGroup` 同时驱动 5×5 个方块的旋转、颜色和透明度，一个 `AnimationMixer` 播放。贴图用 `legacy/public/static/texture/waterNormals.jpg`，复制到 `public/textures/animation-group/`。
- 每个方块要有自己的材质，否则改颜色时会互相影响。
- 立体文字“THREE.JS字体！”：旧字体文件约 28 MB，只取这几个字，裁剪后约 5 KB。写一个一次性脚本，读 `legacy/public/static/font/Source Han Sans CN Normal_Regular.json`，`glyphs` 只保留用到的字，其他字段不变，存为 `public/data/fonts/title.json`。
- 用 `FontLoader` 和 `TextGeometry`，从 `three/addons/` 导入。文字厚度的参数现在叫 `depth`，不是旧代码里的 `height`。
- 参数：播放速度、播放（开关）、显示文字（开关）。

## 完成标准

- 25 个方块同步变化。
- 暂停后停在当前姿态，继续时不跳变。

## 检查和交付

1. 先单独检查：`npm run build && node scripts/smoke.mjs animation-group`。
2. 再运行 `npm run check`，必须退出码为 0。失败就修功能代码，不要改 `scripts/`、`sceneCensus` 或已有的测试来让它通过。
3. 查看截图 `.smoke/animation-group.png`，确认真的能看到效果。如果你看不了图片，就在回复里写“画面未确认”，由我来看。
4. 提交到当前分支，不要推送：`git add -A && git commit -m "feat(T27): 添加动画组"`。
5. 回复我：改了哪些文件，检查结果，每条完成标准是否满足，哪些没有验证，有没有偏离任务要求。

遇到没写清又会影响结果的问题，停下来问我，不要猜。
