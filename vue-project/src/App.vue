<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { demos } from './demos'
import HomeView from './views/HomeView.vue'

const parseHashId = () => window.location.hash.replace(/^#\/?/, '').trim()

const currentId = ref<string>(parseHashId())

const currentDemo = computed(
  () => demos.find((item) => item.id === currentId.value) ?? null
)

const syncFromHash = () => {
  currentId.value = parseHashId()
}

const openDemo = (id: string) => {
  window.location.hash = `#/${id}`
}

const goHome = () => {
  window.location.hash = '#/'
}

onMounted(() => {
  window.addEventListener('hashchange', syncFromHash)
})

onBeforeUnmount(() => {
  window.removeEventListener('hashchange', syncFromHash)
})
</script>

<template>
  <component :is="currentDemo.component" v-if="currentDemo" @back="goHome" />
  <HomeView v-else :demos="demos" @select="openDemo" />
</template>

<style>
*,
*::before,
*::after {
  box-sizing: border-box;
}

html,
body,
#app {
  margin: 0;
  padding: 0;
  width: 100%;
  min-height: 100%;
  background: #070b14;
  color: #f1f5f9;
  font-family:
    Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell,
    'Fira Sans', 'Droid Sans', 'Helvetica Neue', sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}
</style>
