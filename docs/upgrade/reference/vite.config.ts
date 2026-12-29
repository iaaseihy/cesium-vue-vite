import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import { viteStaticCopy } from 'vite-plugin-static-copy'
import { fileURLToPath, URL } from 'node:url'

const cesiumBuild = 'node_modules/cesium/Build/Cesium'
export default defineConfig({
  plugins: [
    vue(),
    viteStaticCopy({
      targets: ['Workers', 'ThirdParty', 'Assets', 'Widgets'].map((dir) => ({
        src: `${cesiumBuild}/${dir}/**/*`,
        dest: 'cesium',
        rename: { stripBase: 4 },
      })),
    }),
  ],
  define: { CESIUM_BASE_URL: JSON.stringify('/cesium/') },
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: { target: 'es2022' },
  // legacy/ 与 docs/ 里也有 index.html 和测试文件，必须显式限定入口，否则会被一起扫描。
  optimizeDeps: { entries: ['index.html'] },
  test: { include: ['tests/**/*.test.ts'] },
})
