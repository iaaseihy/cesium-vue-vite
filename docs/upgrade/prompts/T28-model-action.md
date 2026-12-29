# T28 模型动作

你在一个 Vue 3 + TypeScript 项目里工作，当前目录就是项目根目录，分支是 `upgrade`，不要动 `main`。只完成下面这一个任务，不要顺手改别的。

## 开始前

1. 完整阅读 `AGENTS.md`，里面的规则必须遵守。
2. 阅读参考功能：`src/three/features/time-tunnel/`。
3. 运行 `git status`，确认没有未提交的改动。有就停下来告诉我。

## 任务

新建目录：`src/three/features/model-action/`。`meta.id` 与目录名相同，菜单和路由会自动出现。

标“已实测”的做法在当前版本里跑通过，直接用。标“未实测”的如果走不通，可以换做法，但要在回复里说明原因。
`legacy/` 里的旧代码只用来了解效果和取数据，不要复制它的写法。

- 块：Three.js。分类：`animation`。旧路由：`/animationbinding`。模型压缩已实测，其余未实测。
- 旧页面的冰墩墩模型没有动画，另一个文件 `test-demo.mtl` 不是模型，所以旧页面点击后没有反应。新功能放两个模型：
  - 机器人：`legacy/public/static/gltf/walk/Xbot.glb`，复制到 `public/data/models/`。动作名：`idle`、`walk`、`run`、`agree`、`headShake`、`sad_pose`、`sneak_pose`。
  - 冰墩墩：原文件 17 MB，先压缩到约 2 MB：`npx --yes @gltf-transform/cli optimize legacy/public/static/gltf/dundunBing/dwendwen.gltf public/data/models/dwendwen.glb --compress false --texture-compress webp --texture-size 1024`。节点有 `outer`、`body`、`mask`。
- 切换动作时用 `crossFadeTo` 过渡。`sad_pose` 和 `sneak_pose` 是静止姿势，直接过渡过去即可。
- 点击冰墩墩，显示或隐藏外壳 `outer`，用 `ctx.onClick`。
- 天空盒：`legacy/src/assets/img/skyboxthree/` 的 6 张图，复制到 `public/textures/skybox/`，用 `CubeTextureLoader`，退出时释放。
- 参数：动作（选择）、播放速度。

## 完成标准

- 七个动作都能切换，过渡没有突跳。
- 点击冰墩墩有反应，拖动视角不会误触发。

## 检查和交付

1. 先单独检查：`npm run build && node scripts/smoke.mjs model-action`。
2. 再运行 `npm run check`，必须退出码为 0。失败就修功能代码，不要改 `scripts/`、`sceneCensus` 或已有的测试来让它通过。
3. 查看截图 `.smoke/model-action.png`，确认真的能看到效果。如果你看不了图片，就在回复里写“画面未确认”，由我来看。
4. 提交到当前分支，不要推送：`git add -A && git commit -m "feat(T28): 添加模型动作"`。
5. 回复我：改了哪些文件，检查结果，每条完成标准是否满足，哪些没有验证，有没有偏离任务要求。

遇到没写清又会影响结果的问题，停下来问我，不要猜。
