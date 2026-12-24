<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { Pane } from 'tweakpane'

const emit = defineEmits<{
  back: []
}>()

interface PlanetConfig {
  name: string
  radius: number
  distance: number
  speed: number
  material: string
  moon?: PlanetConfig[]
}

interface PlanetNode extends PlanetConfig {
  mesh: THREE.Mesh
  moon: PlanetNode[]
}

const planets: PlanetConfig[] = [
  {
    name: '水星',
    radius: 0.45,
    distance: 11,
    speed: 0.9,
    material: 'shuixing',
    moon: [],
  },
  {
    name: '金星',
    radius: 0.75,
    distance: 17,
    speed: 0.65,
    material: 'jinxing',
    moon: [],
  },
  {
    name: '地球',
    radius: 0.85,
    distance: 25,
    speed: 0.5,
    material: 'diqiu',
    moon: [
      { name: '月球', radius: 0.22, distance: 2.2, speed: 2.4, material: 'yueqiu' },
    ],
  },
  {
    name: '火星',
    radius: 0.6,
    distance: 33,
    speed: 0.4,
    material: 'huoxing',
    moon: [
      { name: '火卫一', radius: 0.12, distance: 1.4, speed: 3.3, material: 'yueqiu' },
      { name: '火卫二', radius: 0.1, distance: 2.1, speed: 2.0, material: 'yueqiu' },
    ],
  },
  {
    name: '木星',
    radius: 2.1,
    distance: 48,
    speed: 0.22,
    material: 'muxing',
    moon: [
      { name: '木卫一', radius: 0.2, distance: 3.4, speed: 2.8, material: 'yueqiu' },
      { name: '木卫二', radius: 0.18, distance: 4.3, speed: 2.1, material: 'yueqiu' },
      { name: '木卫三', radius: 0.26, distance: 5.4, speed: 1.5, material: 'yueqiu' },
      { name: '木卫四', radius: 0.23, distance: 6.5, speed: 1.05, material: 'yueqiu' },
    ],
  },
  {
    name: '土星',
    radius: 1.75,
    distance: 69,
    speed: 0.16,
    material: 'tuxing',
    moon: [
      { name: '土卫二', radius: 0.14, distance: 3.1, speed: 2.5, material: 'yueqiu' },
      { name: '土卫六', radius: 0.26, distance: 4.5, speed: 1.6, material: 'yueqiu' },
    ],
  },
  {
    name: '天王星',
    radius: 1.25,
    distance: 92,
    speed: 0.11,
    material: 'tianwangxing',
    moon: [
      { name: '天卫三', radius: 0.18, distance: 2.8, speed: 1.8, material: 'yueqiu' },
    ],
  },
  {
    name: '海王星',
    radius: 1.2,
    distance: 118,
    speed: 0.085,
    material: 'haiwangxing',
    moon: [
      { name: '海卫一', radius: 0.2, distance: 3.0, speed: -1.4, material: 'yueqiu' },
    ],
  },
]

const canvasRef = ref<HTMLCanvasElement | null>(null)
let cleanup: (() => void) | null = null

onMounted(() => {
  const canvas = canvasRef.value
  if (!canvas) return

  const textureBasePath = `${import.meta.env.BASE_URL}tatic/texturts/`
  const sunTextureUrl = `${textureBasePath}taiyang.png`

  const loader = new THREE.TextureLoader()
  const textureCache = new Map<string, THREE.Texture>()
  const createdMaterials: THREE.Material[] = []

  const loadMapByName = (name: string): THREE.Texture => {
    const cached = textureCache.get(name)
    if (cached) return cached

    const url = `${textureBasePath}${name}.png`
    const tex = loader.load(
      url,
      (t) => {
        t.colorSpace = THREE.SRGBColorSpace
      },
      undefined,
      (err) => {
        console.error(`[贴图加载失败] ${url}`, err)
      }
    )
    textureCache.set(name, tex)
    return tex
  }

  const pane = new Pane()
  const scene = new THREE.Scene()
  const sphereGeometry = new THREE.SphereGeometry(1, 32, 32)

  const sunTexture = loader.load(
    sunTextureUrl,
    (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace
    },
    undefined,
    (err) => {
      console.error('贴图加载失败:', err)
    }
  )

  const sunBasicMaterial = new THREE.MeshBasicMaterial({
    map: sunTexture,
  })
  const sunMesh = new THREE.Mesh(sphereGeometry, sunBasicMaterial)
  sunMesh.scale.setScalar(5)

  const sunLight = new THREE.PointLight(0xfff2d6, 2.2, 0, 0)
  sunMesh.add(sunLight)

  const hemiLight = new THREE.HemisphereLight(0x9bb8ff, 0x1a1d29, 1)
  scene.add(hemiLight)
  scene.add(sunMesh)

  const camera = new THREE.PerspectiveCamera(
    35,
    window.innerWidth / window.innerHeight,
    0.1,
    400
  )
  camera.position.set(0, 100, 100)

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
  })
  renderer.setSize(window.innerWidth, window.innerHeight)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 3))

  const controls = new OrbitControls(camera, canvas)
  controls.enableDamping = true
  controls.maxDistance = 200
  controls.minDistance = 20

  const buildPlanets = (parent: THREE.Object3D, items: PlanetConfig[]): PlanetNode[] => {
    return items.map((item) => {
      const material = new THREE.MeshStandardMaterial({
        map: loadMapByName(item.material),
        color: 0xffffff,
        roughness: 0.8,
        metalness: 0.0,
      })
      createdMaterials.push(material)

      const planetMesh = new THREE.Mesh(sphereGeometry, material)
      planetMesh.position.x = item.distance
      planetMesh.scale.setScalar(item.radius)
      parent.add(planetMesh)

      const moon = item.moon && item.moon.length > 0 ? buildPlanets(planetMesh, item.moon) : []

      return {
        ...item,
        mesh: planetMesh,
        moon,
      }
    })
  }

  const rotatePlanets = (nodes: PlanetNode[], elapsedTime: number) => {
    nodes.forEach((item) => {
      item.mesh.rotation.y += 0.01 * item.speed
      const angle = elapsedTime * item.speed * 0.2
      item.mesh.position.x = Math.sin(angle) * item.distance
      item.mesh.position.z = Math.cos(angle) * item.distance
      if (item.moon.length > 0) {
        rotatePlanets(item.moon, elapsedTime)
      }
    })
  }

  const planetNodes = buildPlanets(scene, planets)

  let isDisposed = false
  let cubeTexture: THREE.CubeTexture | null = null

  const loadBackground = async () => {
    const bgLoader = new THREE.CubeTextureLoader().setPath(`${textureBasePath}bg-map/`)
    try {
      const loaded = await bgLoader.loadAsync([
        'px.png',
        'nx.png',
        'py.png',
        'ny.png',
        'pz.png',
        'nz.png',
      ])
      if (isDisposed) {
        loaded.dispose()
        return
      }
      cubeTexture = loaded
      scene.background = loaded
    } catch (err) {
      console.error('[背景贴图加载失败]', err)
    }
  }
  void loadBackground()

  const handleResize = () => {
    camera.aspect = window.innerWidth / window.innerHeight
    camera.updateProjectionMatrix()
    renderer.setSize(window.innerWidth, window.innerHeight)
  }
  window.addEventListener('resize', handleResize)

  const timer = new THREE.Timer()
  timer.connect(document)

  let rafId = 0
  const renderLoop = (timestamp?: number) => {
    if (isDisposed) return
    timer.update(timestamp)
    const elapsedTime = timer.getElapsed()
    rotatePlanets(planetNodes, elapsedTime)

    controls.update()
    renderer.render(scene, camera)
    rafId = window.requestAnimationFrame(renderLoop)
  }
  rafId = window.requestAnimationFrame(renderLoop)

  cleanup = () => {
    isDisposed = true
    window.cancelAnimationFrame(rafId)
    window.removeEventListener('resize', handleResize)
    timer.disconnect()
    timer.dispose()
    pane.dispose()
    controls.dispose()
    sphereGeometry.dispose()
    sunBasicMaterial.dispose()
    sunTexture.dispose()
    textureCache.forEach((tex) => tex.dispose())
    textureCache.clear()
    createdMaterials.forEach((mat) => mat.dispose())
    if (cubeTexture) {
      cubeTexture.dispose()
      cubeTexture = null
    }
    renderer.dispose()
  }
})

onBeforeUnmount(() => {
  cleanup?.()
  cleanup = null
})
</script>

<template>
  <div class="solar-page">
    <canvas ref="canvasRef" class="solar-canvas" />
    <button type="button" class="back-btn" @click="emit('back')">
      ← 返回首页
    </button>
    <div class="hint">拖拽旋转 · 滚轮缩放</div>
  </div>
</template>

<style scoped>
.solar-page {
  position: relative;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  background: #000;
}

.solar-canvas {
  display: block;
  width: 100%;
  height: 100%;
}

.back-btn {
  position: fixed;
  top: 16px;
  left: 16px;
  z-index: 20;
  padding: 8px 16px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 999px;
  background: rgba(10, 15, 28, 0.68);
  backdrop-filter: blur(10px);
  color: #f8fafc;
  font-size: 14px;
  line-height: 1.2;
  cursor: pointer;
  transition:
    background-color 0.2s ease,
    border-color 0.2s ease,
    transform 0.2s ease;
}

.back-btn:hover {
  background: rgba(30, 41, 59, 0.85);
  border-color: rgba(148, 163, 184, 0.45);
  transform: translateY(-1px);
}

.hint {
  position: fixed;
  bottom: 16px;
  left: 16px;
  z-index: 20;
  padding: 6px 12px;
  border-radius: 999px;
  background: rgba(10, 15, 28, 0.55);
  backdrop-filter: blur(8px);
  color: rgba(226, 232, 240, 0.78);
  font-size: 12px;
  pointer-events: none;
}
</style>
