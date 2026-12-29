import './styles/base.css'
import { createApp } from 'vue'
import { createRouter, createWebHashHistory } from 'vue-router'
import App from './App.vue'

const Empty = { render: () => null }
const router = createRouter({
  history: createWebHashHistory(),
  routes: [{ path: '/', component: Empty }, { path: '/f/:id', name: 'feature', component: Empty }],
})

const app = createApp(App).use(router)
// 等地址解析完再挂载，否则会先按首页处理，白白加载一次 Cesium。
void router.isReady().then(() => app.mount('#app'))
