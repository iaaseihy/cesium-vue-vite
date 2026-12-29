# Geo Lab

三维可视化功能集，分三块：Cesium 地球、Three.js 场景、通用能力（登录注册、大屏等）。所有功能共用一套菜单、参数面板和清理机制。

## 启动

需要 Node 22.12 或更高版本。

```bash
cp .env.example .env.local   # 填入 Cesium ion token
npm ci
npm run dev
```

没有 token 也能启动，但看不到地形和建筑。

## 检查

```bash
npx playwright install chromium   # 只需要一次
npm run check
```

依次做类型检查、单元测试、打包和浏览器测试。每个功能的截图在 `.smoke/`。

## 新增功能

在 `src/cesium/features/`、`src/three/features/` 或 `src/pages/` 下新建一个目录，菜单和路由会自动出现。规则和范例见 [AGENTS.md](AGENTS.md)。

## 旧代码

重构前的代码在 `legacy/`，正在逐个迁移，不要在里面继续开发。计划和任务见 [docs/upgrade](docs/upgrade/README.md)。
