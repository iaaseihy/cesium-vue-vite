<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useLab } from '@/composables/useLab'
import { BLOCKS, features } from '@/core/registry'
import type { BlockId } from '@/core/types'
import FeatureThumb from './FeatureThumb.vue'
import LabIcon from './LabIcon.vue'
import SearchEmpty from './SearchEmpty.vue'
import { isTyping } from '@/lib/typing'

const { active } = useLab()
const query = ref('')
const term = computed(() => query.value.trim().toLowerCase())
const block = ref<BlockId>('cesium')
defineProps<{ expanded: boolean }>()
defineEmits<{ expand: [value: boolean] }>()
const search = ref<HTMLInputElement>()
const list = ref<HTMLElement>()
const collapsed = ref(new Set<string>())
const foldedResults = ref(new Set<string>())
const folded = computed(() => term.value ? foldedResults.value : collapsed.value)

watch(active, async (feature) => {
  if (!feature) return
  block.value = feature.block
  folded.value.delete(`${feature.block}-${feature.category}`)
  await nextTick()
  list.value?.querySelector('.on')?.scrollIntoView({ block: 'nearest' })
})
watch(term, () => {
  foldedResults.value.clear()
  list.value?.scrollTo(0, 0)
})

const groups = computed(() => {
  const matched = features.filter(f => term.value
    ? [f.title, f.subtitle, f.summary, f.id].some(text => text?.toLowerCase().includes(term.value))
    : f.block === block.value)
  return BLOCKS.flatMap(b => b.categories.map(c => ({
    id: `${b.id}-${c.id}`, label: c.label, items: matched.filter(f => f.block === b.id && f.category === c.id),
  }))).filter(group => group.items.length)
})

function toggle(id: string) {
  if (!folded.value.delete(id)) folded.value.add(id)
}
function clearSearch() {
  query.value = ''
  search.value?.focus()
}
function focusSearch(event: KeyboardEvent) {
  if (event.key !== '/' || isTyping(event) || event.ctrlKey || event.metaKey || event.altKey) return
  event.preventDefault()
  search.value?.focus()
}
onMounted(() => window.addEventListener('keydown', focusSearch))
onUnmounted(() => window.removeEventListener('keydown', focusSearch))
</script>

<template>
  <nav class="panel" :class="{ expanded }" aria-label="功能列表">
    <header>
      <div class="search">
        <LabIcon name="search" />
        <input ref="search" v-model="query" type="search" aria-label="搜索功能" :placeholder="`搜索 ${features.length} 个功能`"
          @focus="$emit('expand', true)" @input="$emit('expand', true)" />
        <button v-if="query" aria-label="清空搜索" @click="clearSearch"><LabIcon name="close" /></button>
        <kbd v-else>/</kbd>
      </div>
      <button class="button toggle" :aria-expanded="expanded" @click="$emit('expand', !expanded)">
        <LabIcon name="layers" />{{ expanded ? '收起列表' : '选择功能' }}
      </button>
      <div class="blocks" role="group" aria-label="功能分块">
        <button v-for="item in BLOCKS" :key="item.id" :aria-pressed="!term && block === item.id"
          @click="block = item.id; query = ''">{{ item.label }}</button>
      </div>
    </header>
    <div ref="list" class="scroll">
      <section v-for="group in groups" :key="group.id">
        <h2>
          <button :aria-expanded="!folded.has(group.id)" :aria-controls="group.id" @click="toggle(group.id)">
            {{ group.label }}<span class="count number">{{ group.items.length }}</span><LabIcon name="chevron" />
          </button>
        </h2>
        <div v-show="!folded.has(group.id)" :id="group.id" class="cards">
          <RouterLink v-for="item in group.items" :key="item.id" :to="`/f/${item.id}`" :title="item.summary"
            :class="{ on: active?.id === item.id }" @click="$emit('expand', false)">
            <FeatureThumb :key="item.thumb" :src="item.thumb" />
            <span class="copy"><strong>{{ item.title }}</strong><small>{{ item.subtitle ?? item.summary }}</small></span>
          </RouterLink>
        </div>
      </section>
      <SearchEmpty v-if="!groups.length" :query="query" @clear="clearSearch" />
    </div>
  </nav>
</template>

<style scoped>
nav { display: flex; flex-direction: column; overflow: hidden; }
header { padding: var(--gap) var(--gap) 0; border-bottom: var(--stroke-base); }
.search {
  display: flex; align-items: center; gap: var(--unit); height: var(--control); padding-inline: var(--space-3);
  background: var(--inset); border: var(--stroke-base); border-radius: var(--radius-small); color: var(--muted);
}
.search:focus-within { border-color: var(--accent); color: var(--accent); }
input { flex: 1; min-width: 0; height: 100%; padding: 0; background: none; border: 0; color: var(--text); outline: none; }
input::placeholder { color: var(--muted); }
input::-webkit-search-cancel-button { display: none; }
.search button { display: grid; place-items: center; width: var(--space-6); height: 100%; }
.blocks { display: flex; margin-top: var(--unit); }
.blocks button {
  flex: 1; height: var(--control); color: var(--muted); font-weight: 500;
  border-bottom: 2px solid transparent; transition: color var(--quick), border-color var(--quick);
}
.blocks button:hover, h2 button:hover { color: var(--text); }
.blocks button[aria-pressed="true"] { color: var(--accent); border-color: currentColor; }
.scroll { overflow: auto; padding: var(--space-1) var(--space-3) var(--gap); overscroll-behavior: contain; }
section + section { margin-top: var(--unit); }
h2 { margin: 0; font-size: var(--caption); font-weight: 600; }
h2 button { display: flex; align-items: center; gap: var(--unit); width: 100%; height: var(--control); padding-inline: var(--space-1); color: var(--muted); }
.count { font-size: var(--micro); font-weight: 500; padding: 0 var(--space-1); line-height: 16px; border: var(--stroke-base); border-radius: var(--radius-xs); }
h2 svg { margin-left: auto; transition: transform var(--enter); }
h2 [aria-expanded="false"] svg { transform: rotate(-90deg); }
.cards { display: grid; gap: var(--unit); grid-template-columns: minmax(0, 1fr); }
.cards a {
  display: flex; align-items: center; gap: var(--space-3); padding: 0 var(--unit); height: var(--card-height);
  border: var(--stroke-raised); border-radius: var(--radius-small); background: var(--raised); color: var(--text); text-decoration: none;
  transition: transform var(--enter), background var(--quick), border-color var(--quick), box-shadow var(--quick);
}
.copy { flex: 1; min-width: 0; }
strong, small { display: block; white-space: nowrap; text-overflow: ellipsis; overflow: hidden; }
strong { font-size: var(--body); font-weight: 500; }
small { font-size: var(--caption); color: var(--muted); }
.cards a:hover { background: var(--hover); border-color: var(--highlight); box-shadow: var(--shadow-1); }
.cards a.on { background: var(--selected); border-color: var(--selected-line); color: var(--accent); }
.cards a.on::after { content: ''; width: var(--unit); height: var(--unit); margin-right: var(--space-1); border-radius: 50%; background: currentColor; }
.cards a.on:hover { border-color: var(--accent); }
@media (prefers-reduced-motion: no-preference) {
  .cards a:hover { transform: translateY(-1px); }
  .cards a:hover .thumb { transform: scale(1.03); }
}
.toggle { display: none; }
@media (max-width: 960px) {
  header { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: var(--unit); padding: var(--unit); }
  nav:not(.expanded) header { border: none; }
  .toggle { display: flex; padding-inline: var(--space-3); font-size: var(--caption); }
  nav:not(.expanded) :is(.blocks, .scroll), kbd { display: none; }
  .blocks { grid-column: 1 / -1; margin: 0 0 calc(-1 * var(--unit)); }
}
</style>
