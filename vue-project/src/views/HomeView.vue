<script setup lang="ts">
import type { DemoItem } from '../demos'

defineProps<{
  demos: DemoItem[]
}>()

const emit = defineEmits<{
  select: [id: string]
}>()
</script>

<template>
  <div class="home">
    <div class="home-inner">
      <header class="hero">
        <div class="hero-top">
          <span class="badge">共 {{ demos.length }} 个案例</span>
        </div>
        <h1 class="title">Three.js 案例集</h1>
        <p class="subtitle">点击任意案例卡片即可进入对应的 3D 交互场景</p>
      </header>

      <main class="grid">
        <a
          v-for="demo in demos"
          :key="demo.id"
          :href="`#/${demo.id}`"
          class="card"
          @click.prevent="emit('select', demo.id)"
        >
          <div class="card-banner">
            <div class="orbit orbit-lg" />
            <div class="orbit orbit-sm" />
            <div
              class="planet-preview"
              :style="{ backgroundImage: `url(${demo.cover})` }"
            />
          </div>

          <div class="card-body">
            <div class="card-heading">
              <h2 class="card-title">{{ demo.title }}</h2>
              <span class="card-subtitle">{{ demo.subtitle }}</span>
            </div>
            <p class="card-desc">{{ demo.description }}</p>

            <div class="card-tags">
              <span v-for="tag in demo.tags" :key="tag" class="tag">
                {{ tag }}
              </span>
            </div>

            <div class="card-footer">
              <span class="enter-link">进入案例 →</span>
            </div>
          </div>
        </a>
      </main>
    </div>
  </div>
</template>

<style scoped>
.home {
  min-height: 100vh;
  padding: 64px 24px 80px;
  background:
    radial-gradient(circle at 20% 10%, rgba(56, 189, 248, 0.12), transparent 38%),
    radial-gradient(circle at 80% 0%, rgba(251, 146, 60, 0.1), transparent 34%),
    #070b14;
}

.home-inner {
  max-width: 1120px;
  margin: 0 auto;
}

.hero {
  margin-bottom: 40px;
}

.hero-top {
  margin-bottom: 14px;
}

.badge {
  display: inline-flex;
  align-items: center;
  padding: 4px 12px;
  border-radius: 999px;
  border: 1px solid rgba(148, 163, 184, 0.25);
  background: rgba(15, 23, 42, 0.72);
  color: #cbd5e1;
  font-size: 13px;
}

.title {
  margin: 0 0 10px;
  font-size: clamp(2rem, 4vw, 2.85rem);
  font-weight: 700;
  letter-spacing: -0.02em;
  color: #f8fafc;
}

.subtitle {
  margin: 0;
  color: #94a3b8;
  font-size: 16px;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 24px;
}

.card {
  display: flex;
  flex-direction: column;
  border-radius: 18px;
  overflow: hidden;
  border: 1px solid rgba(148, 163, 184, 0.16);
  background: rgba(15, 23, 42, 0.76);
  text-decoration: none;
  color: inherit;
  transition:
    transform 0.24s ease,
    border-color 0.24s ease,
    box-shadow 0.24s ease;
}

.card:hover {
  transform: translateY(-5px);
  border-color: rgba(251, 191, 36, 0.5);
  box-shadow: 0 18px 42px rgba(2, 6, 23, 0.58);
}

.card-banner {
  position: relative;
  height: 190px;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  background:
    radial-gradient(circle at 50% 50%, rgba(251, 146, 60, 0.22), transparent 55%),
    radial-gradient(circle at 18% 24%, rgba(255, 255, 255, 0.45) 0 1px, transparent 1.5px),
    radial-gradient(circle at 82% 28%, rgba(255, 255, 255, 0.38) 0 1.2px, transparent 1.7px),
    radial-gradient(circle at 72% 76%, rgba(255, 255, 255, 0.35) 0 1px, transparent 1.5px),
    radial-gradient(circle at 26% 78%, rgba(255, 255, 255, 0.28) 0 1px, transparent 1.5px),
    #040711;
}

.orbit {
  position: absolute;
  border-radius: 50%;
  border: 1px solid rgba(148, 163, 184, 0.2);
  pointer-events: none;
}

.orbit-lg {
  width: 240px;
  height: 112px;
  transform: rotate(-14deg);
}

.orbit-sm {
  width: 170px;
  height: 78px;
  transform: rotate(-14deg);
}

.planet-preview {
  position: relative;
  width: 84px;
  height: 84px;
  border-radius: 50%;
  background-size: 200% 100%;
  background-position: center;
  box-shadow:
    inset -12px -10px 24px rgba(0, 0, 0, 0.35),
    0 0 36px rgba(251, 146, 60, 0.55),
    0 0 72px rgba(251, 191, 36, 0.22);
  transition: transform 0.35s ease;
}

.card:hover .planet-preview {
  transform: scale(1.06);
}

.card-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  padding: 20px 22px 22px;
}

.card-heading {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
}

.card-title {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  color: #f8fafc;
}

.card-subtitle {
  font-size: 13px;
  color: #94a3b8;
}

.card-desc {
  margin: 0 0 16px;
  font-size: 14px;
  line-height: 1.65;
  color: #cbd5e1;
}

.card-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 18px;
}

.tag {
  padding: 3px 10px;
  border-radius: 999px;
  background: rgba(30, 41, 59, 0.9);
  border: 1px solid rgba(148, 163, 184, 0.16);
  color: #bae6fd;
  font-size: 12px;
}

.card-footer {
  margin-top: auto;
  display: flex;
  justify-content: flex-end;
}

.enter-link {
  font-size: 14px;
  font-weight: 500;
  color: #fbbf24;
  transition: transform 0.2s ease;
}

.card:hover .enter-link {
  transform: translateX(3px);
}
</style>
