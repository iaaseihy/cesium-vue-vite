interface ImportMetaEnv { readonly VITE_CESIUM_ION_TOKEN: string }
declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent
  export default component
}
