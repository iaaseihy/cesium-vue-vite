# T35 界面重做

你在一个 Vue 3 + TypeScript 项目里工作，当前目录就是项目根目录，分支是 `upgrade`，不要动 `main`。只完成下面这一个任务，不要顺手改别的。

## 开始前

1. 完整阅读 `AGENTS.md`，里面的规则必须遵守。
2. 阅读 `src/App.vue`、`src/ui/` 下全部文件、`src/styles/base.css`、`src/pages/account/index.vue`、`src/core/registry.ts`。
3. 阅读 `docs/upgrade/reference-polish/scripts/ui.py`。里面用字符串写好了一整套新界面的代码，这个任务就是把它搬进现在的源码。**不要运行这个脚本**，它还会改森林的旧代码，运行会报错。
4. 运行 `git status`，确认没有未提交的改动。有就停下来告诉我。

## 现在的问题

- 选中项是一大块亮黄色，比地图还抢眼；滑块、下拉框、颜色框都是浏览器原样。
- 左侧列表只有文字，看不出每个功能长什么样。
- 状态栏的提示文字较长时，会盖住左下角的版权标识。

## 任务

照 `ui.py` 里 `# ---- 界面 ----` 之后的内容改，按下面的顺序：

1. `src/styles/base.css`：整份换成 `ui.py` 里的版本。强调色从黄色 `#ffd166` 换成橙色 `#ff7a45`，新增 `.button` 等公共样式。
2. `src/core/registry.ts`：给 `Feature` 加可选字段 `thumb`，用 `import.meta.glob` 读取各功能目录里的 `thumb.webp`。现在还没有图片，由 T36 生成，没有图片时显示占位色块。
3. `src/ui/FeatureList.vue`：换掉 `<template>` 和 `<style>`，`<script>` 保留现在的。注意 `ui.py` 里的 `<div class="scroll">` 少了 `ref="list"`，必须写成 `<div ref="list" class="scroll">`，否则切换功能时列表不会滚动到选中项。
4. `src/ui/ParamControl.vue`：整份换成 `ui.py` 里的版本。选项不超过 3 个时直接摊开成分段按钮。
5. `src/ui/Inspector.vue`：增加“恢复默认参数”按钮，只在有参数被改动时出现；换掉页脚和样式。
6. `src/App.vue`、`src/pages/account/index.vue`：照 `ui.py` 逐处替换，按钮文字和输入框的标签一个字都不要改，测试靠它们定位。
7. `src/ui/StatusBar.vue`：照 `ui.py` 改成胶囊形。另外给提示文字加 `max-width: 420px`、单行省略号和 `title` 属性，让它不再盖住版权标识。

`grep -rn "ffd166" src` 检查残留：功能参数里的默认颜色可以保留，界面样式里不能有。

8. `docs/upgrade/README.md` 的“界面与交互”里还写着旧的强调色，改成新的。

## 不要做

- 不要隐藏或缩小页面上的 `.credits`，数据源要求保留版权标识。
- 不要新增依赖和字体文件。

## 完成标准

- 1280×720 下左侧列表、右侧面板、状态栏、版权标识互不遮挡。
- 390×844 的窄屏下列表和面板都能滚动，按钮不超出屏幕。
- 键盘按 Tab 能走到每个控件，焦点有可见的描边。

## 检查和交付

1. 确认 `.env.local` 里有 `VITE_CESIUM_ION_TOKEN`。没有的话，裁剪、压平、植被、泛光墙、地形整平这 5 个功能一定失败，先停下来告诉我。
2. 运行 `npm run check`，必须退出码为 0。失败就修自己的代码，不要改 `scripts/`、`sceneCensus` 或已有的测试来让它通过。
3. 查看 `.smoke/clouds.png`、`.smoke/account.png`、`.smoke/clip.png`。如果你看不了图片，就在回复里写“画面未确认”，由我来看。
4. 在 `docs/upgrade/TASKS.md` 里把 T35 打勾，然后提交：`git add -A && git commit -m "feat(T35): 重做界面"`。不要推送。
5. 回复我：改了哪些文件，检查结果，每条完成标准是否满足，哪些没有验证，有没有偏离任务要求。

遇到没写清又会影响结果的问题，停下来问我，不要猜。
