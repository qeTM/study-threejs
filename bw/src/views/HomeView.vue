<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { HemisphereDome, type DomeApi } from '@/scene/HemisphereDome'

const container = ref<HTMLDivElement | null>(null)
const inside = ref(false)

let dome: DomeApi | null = null
let resizeObserver: ResizeObserver | null = null

onMounted(() => {
  if (!container.value) return
  dome = new HemisphereDome({ container: container.value })
  dome.start()
  dome.onModeChange = (v) => (inside.value = v)

  resizeObserver = new ResizeObserver(() => dome?.resize())
  resizeObserver.observe(container.value)
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  dome?.dispose()
  dome = null
})

function toggleView() {
  dome?.toggleView()
}
</script>

<template>
  <div class="stage">
    <div ref="container" class="canvas-wrap"></div>

    <div class="hud">
      <div class="hud-title">
        <span class="dot" :class="{ on: inside }"></span>
        {{ inside ? '穹顶内部 · 看不到外面' : '穹顶外部 · 透视看到里面' }}
      </div>
      <button class="btn" @click="toggleView">
        {{ inside ? '回到外部视角' : '进入穹顶内部' }}
      </button>
      <p class="hud-tip">拖拽旋转 · 滚轮缩放 · 双击切换内外视角</p>
    </div>
  </div>
</template>

<style scoped>
.stage {
  position: relative;
  width: 100%;
  height: 100vh;
  min-height: 420px;
  overflow: hidden;
  background: radial-gradient(circle at 50% 60%, #0b1a3a 0%, #02040a 70%);
}

.canvas-wrap {
  position: absolute;
  inset: 0;
}

.canvas-wrap :deep(canvas) {
  display: block;
  width: 100% !important;
  height: 100% !important;
  cursor: grab;
}

.canvas-wrap :deep(canvas:active) {
  cursor: grabbing;
}

.hud {
  position: absolute;
  left: 50%;
  bottom: 22px;
  transform: translateX(-50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 12px 18px;
  border-radius: 14px;
  background: rgba(8, 16, 36, 0.55);
  border: 1px solid rgba(120, 170, 255, 0.18);
  backdrop-filter: blur(10px);
  color: #dbe8ff;
  font-size: 13px;
  user-select: none;
  z-index: 10;
}

.hud-title {
  display: flex;
  align-items: center;
  gap: 8px;
  letter-spacing: 0.04em;
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #4f8cff;
  box-shadow: 0 0 10px #4f8cff;
  transition: background 0.3s, box-shadow 0.3s;
}

.dot.on {
  background: #ffb24d;
  box-shadow: 0 0 10px #ffb24d;
}

.btn {
  padding: 7px 18px;
  border-radius: 999px;
  border: 1px solid rgba(140, 190, 255, 0.45);
  background: linear-gradient(180deg, rgba(70, 120, 220, 0.55), rgba(30, 60, 130, 0.55));
  color: #eaf2ff;
  font-size: 13px;
  cursor: pointer;
  transition: transform 0.15s, box-shadow 0.15s, background 0.15s;
}

.btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 6px 20px rgba(80, 140, 255, 0.35);
  background: linear-gradient(180deg, rgba(90, 145, 245, 0.7), rgba(40, 80, 165, 0.7));
}

.btn:active {
  transform: translateY(0);
}

.hud-tip {
  color: rgba(180, 205, 255, 0.55);
  font-size: 12px;
}

@media (max-width: 640px) {
  .hud-tip {
    display: none;
  }
}
</style>
