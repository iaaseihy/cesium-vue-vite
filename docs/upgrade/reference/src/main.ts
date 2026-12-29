import 'cesium/Build/Cesium/Widgets/widgets.css'
import './styles/base.css'
import { createApp } from 'vue'
import { createRouter, createWebHashHistory } from 'vue-router'
import App from './App.vue'

const Empty = { render: () => null }
const router = createRouter({
  history: createWebHashHistory(),
  routes: [{ path: '/', component: Empty }, { path: '/f/:id', name: 'feature', component: Empty }],
})

createApp(App).use(router).mount('#app')
