# T36 功能缩略图

你在一个 Vue 3 + TypeScript 项目里工作，当前目录就是项目根目录，分支是 `upgrade`，不要动 `main`。只完成下面这一个任务，不要顺手改别的。

前置任务：T35。T20、T21、T22 会改变画面，最好也先做完，免得重拍。

## 开始前

1. 完整阅读 `AGENTS.md`，里面的规则必须遵守。
2. 阅读 `docs/upgrade/reference-polish/scripts/ui.py` 末尾 `write('scripts/thumbs.mjs', ...)` 这一段，里面是上一版截图脚本。**不要运行 `ui.py`**。
3. 运行 `git status`，确认没有未提交的改动。有就停下来告诉我。

## 任务

仓库里现在没有任何 `thumb.webp`。新建 `scripts/thumbs.mjs`，在 `package.json` 加一行脚本 `"thumbs": "node scripts/thumbs.mjs"`，然后生成全部 15 张。上一版有两个问题，要在新脚本里改掉：

1. **每张图都带 Cesium 水印。** 原因：`src/cesium/stage.ts` 的 `setVisible` 直接写了元素的 `style.visibility`，优先级高于样式表，所以脚本里的 `.credits { visibility: hidden }` 不起作用。改成 `.credits { display: none !important }`。只在截图时隐藏，页面上的版权标识必须保留。
2. **`account` 那张是空白。** 原因没有查清。先去掉脚本里的 `.chrome { display: block !important }`，保持原来的网格布局，只把 `.page` 以外的部分设为 `visibility: hidden !important`。截图前用 `page.locator('.page').waitFor()` 等页面出现。如果还是空白，把浏览器控制台的报错告诉我。

其他要求：

- 截图视口 960×600，输出 272×168 的 WebP，单张不超过 25 KB。
- 地球类功能要等 `viewer.scene.globe.tilesLoaded` 为真再截，最多等 60 秒。
- 生成后逐张检查：把图片读成像素，亮度标准差小于 6 的判为空白，脚本报错并退出码为 1。
- 软件渲染很慢，全部生成要几分钟，放在后台运行并把输出写到文件。

## 完成标准

- `find src -name thumb.webp | wc -l` 输出 15。
- 左侧列表每一项都有图，没有水印，`account` 能看到登录表单。

## 检查和交付

1. `npm run dev` 打开开发服务器，另开一个终端运行 `npm run thumbs`。
2. 运行 `npm run check`，必须退出码为 0。需要 `.env.local` 里有 `VITE_CESIUM_ION_TOKEN`。失败就修自己的代码，不要改 `sceneCensus` 或已有的测试来让它通过。
3. 如果你看不了图片，就在回复里写“画面未确认”，由我来看。
4. 在 `docs/upgrade/TASKS.md` 里把 T36 打勾，然后提交：`git add -A && git commit -m "feat(T36): 功能缩略图"`。不要推送。
5. 回复我：改了哪些文件，检查结果，每条完成标准是否满足，哪些没有验证，有没有偏离任务要求。

遇到没写清又会影响结果的问题，停下来问我，不要猜。
