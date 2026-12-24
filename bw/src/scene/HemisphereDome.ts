import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

export interface DomeOptions {
  container: HTMLElement
}

export interface DomeApi {
  start: () => void
  resize: () => void
  dispose: () => void
  toggleView: () => void
  onModeChange?: (inside: boolean) => void
}

const R = 100 // 半球半径
const EYE = 1.65 // 人眼高度
const CAMERA_R = R * 2.45 // 相机到球心的距离

/* ---------------- 纹理 & 几何工具 ---------------- */

function glowTexture(): THREE.CanvasTexture {
  const size = 128
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.25, 'rgba(200,225,255,0.85)')
  g.addColorStop(0.55, 'rgba(120,170,255,0.28)')
  g.addColorStop(1, 'rgba(60,100,200,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

// 半球几何（上半球），-phi 让 u 从左到右扫过
function buildDomeGeometry(): THREE.SphereGeometry {
  return new THREE.SphereGeometry(R, 72, 48, -Math.PI / 2, Math.PI * 2, 0, Math.PI / 2)
}

/* ---------------- ① 穹顶内部：夜空贴图（含地平线日出 + 银河 + 星星） ---------------- */

function createSkyTexture(): THREE.CanvasTexture {
  const W = 2048
  const H = 1024
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')!

  const horizonY = H * 0.78

  // 垂直渐变：天顶深蓝 → 中层蓝 → 地平线暖色辉光
  const vg = ctx.createLinearGradient(0, 0, 0, H)
  vg.addColorStop(0.0, '#02050f')
  vg.addColorStop(0.25, '#06102a')
  vg.addColorStop(0.5, '#0d2450')
  vg.addColorStop(0.66, '#173a74')
  vg.addColorStop(0.74, '#2a4f8e')
  vg.addColorStop(0.79, '#7d5a6a')
  vg.addColorStop(0.84, '#e08a52')
  vg.addColorStop(0.90, '#ffb970')
  vg.addColorStop(0.95, '#3a2a3a')
  vg.addColorStop(1.0, '#0a0a14')
  ctx.fillStyle = vg
  ctx.fillRect(0, 0, W, H)

  // 日出方向辉光（多个径向渐变模拟大气散射）
  const sunX = W * 0.58
  const sunGlow = (x: number, y: number, r: number, stops: [number, string][]) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    stops.forEach(([p, col]) => g.addColorStop(p, col))
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.fillStyle = g
    ctx.fillRect(x - r, y - r, r * 2, r * 2)
    ctx.restore()
  }
  sunGlow(sunX, horizonY, W * 0.55, [
    [0, 'rgba(255,190,120,0.55)'],
    [0.22, 'rgba(255,140,80,0.32)'],
    [0.5, 'rgba(180,90,70,0.16)'],
    [1, 'rgba(0,0,0,0)'],
  ])
  sunGlow(sunX, horizonY, W * 0.22, [
    [0, 'rgba(255,230,190,0.85)'],
    [0.35, 'rgba(255,170,100,0.4)'],
    [1, 'rgba(0,0,0,0)'],
  ])

  // 银河带（斜向星尘）
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  const band = ctx.createLinearGradient(W * 0.05, H * 0.55, W * 0.9, H * 0.08)
  band.addColorStop(0, 'rgba(70,110,200,0)')
  band.addColorStop(0.35, 'rgba(90,130,220,0.10)')
  band.addColorStop(0.5, 'rgba(140,170,240,0.16)')
  band.addColorStop(0.7, 'rgba(90,130,220,0.10)')
  band.addColorStop(1, 'rgba(70,110,200,0)')
  ctx.fillStyle = band
  ctx.translate(W * 0.48, H * 0.34)
  ctx.rotate(-0.32)
  ctx.fillRect(-W * 0.55, -H * 0.1, W * 1.1, H * 0.2)
  ctx.restore()

  // 星星：随机分布，靠近银河带更密；地平线上方略微减少
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  ctx.fillStyle = '#ffffff'
  const rand = (min: number, max: number) => min + Math.random() * (max - min)
  for (let i = 0; i < 2600; i++) {
    const x = Math.random() * W
    const y = Math.pow(Math.random(), 1.15) * horizonY * 0.98
    const size = Math.random() < 0.9 ? rand(0.4, 1.15) : rand(1.2, 2.4)
    const alpha = rand(0.25, 0.95) * (1 - (y / horizonY) * 0.35)
    ctx.globalAlpha = alpha
    ctx.beginPath()
    ctx.arc(x, y, size, 0, Math.PI * 2)
    ctx.fill()
  }
  // 少量亮星带柔光
  for (let i = 0; i < 90; i++) {
    const x = Math.random() * W
    const y = Math.pow(Math.random(), 1.3) * horizonY * 0.9
    const r = rand(2.5, 6)
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, 'rgba(255,255,255,0.95)')
    g.addColorStop(0.35, 'rgba(170,205,255,0.45)')
    g.addColorStop(1, 'rgba(120,160,255,0)')
    ctx.globalAlpha = 1
    ctx.fillStyle = g
    ctx.fillRect(x - r, y - r, r * 2, r * 2)
  }
  ctx.restore()

  // 地平线下的暗色地面
  const groundGrad = ctx.createLinearGradient(0, horizonY - 6, 0, H)
  groundGrad.addColorStop(0, 'rgba(8,10,22,0.0)')
  groundGrad.addColorStop(0.15, 'rgba(8,10,22,0.85)')
  groundGrad.addColorStop(1, 'rgba(2,3,8,1)')
  ctx.fillStyle = groundGrad
  ctx.fillRect(0, horizonY - 6, W, H - horizonY + 6)

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.anisotropy = 8
  return tex
}

/* ---------------- ② 地面径向纹理 ---------------- */

function createGroundTexture(): THREE.CanvasTexture {
  const size = 1024
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, '#16305e')
  g.addColorStop(0.35, '#0d2148')
  g.addColorStop(0.7, '#07132c')
  g.addColorStop(1, '#030710')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  // 细环纹
  ctx.strokeStyle = 'rgba(90,140,230,0.06)'
  for (let r = 40; r < size / 2; r += 46) {
    ctx.beginPath()
    ctx.arc(size / 2, size / 2, r, 0, Math.PI * 2)
    ctx.stroke()
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/* ---------------- ③ 外部玻璃壳纹理（六边形暗纹） ---------------- */

function createShellTexture(): THREE.CanvasTexture {
  const size = 256
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')!
  ctx.clearRect(0, 0, size, size)
  const s = 32
  const h = s * Math.sqrt(3)
  ctx.strokeStyle = 'rgba(120,180,255,0.35)'
  ctx.lineWidth = 1
  const hex = (cx: number, cy: number) => {
    ctx.beginPath()
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i + Math.PI / 6
      const x = cx + s * 0.62 * Math.cos(a)
      const y = cy + s * 0.62 * Math.sin(a)
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
    }
    ctx.closePath()
    ctx.stroke()
  }
  for (let row = -1; row < size / h + 1; row++) {
    for (let col = -1; col < size / (s * 1.07) + 1; col++) {
      const ox = col * s * 1.07 + (row % 2 ? s * 0.535 : 0)
      hex(ox, row * h * 0.5)
    }
  }
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(14, 7)
  return tex
}

/* ---------------- 主类 ---------------- */

export class HemisphereDome implements DomeApi {
  private container: HTMLElement
  private renderer: THREE.WebGLRenderer
  private scene: THREE.Scene
  private camera: THREE.PerspectiveCamera
  private controls: OrbitControls

  private domeGroup: THREE.Group
  private insideGroup: THREE.Group
  private silhouetteMat: THREE.ShaderMaterial
  private shellMat: THREE.MeshBasicMaterial
  private starField: THREE.Points
  private sparkleField: THREE.Points
  private sunDisc: THREE.Mesh
  private sunGlowMat: THREE.SpriteMaterial
  private time = 0
  private raf = 0
  private disposed = false

  private inside = false
  private tween: { from: THREE.Vector3; to: THREE.Vector3; start: number; dur: number } | null = null
  private downPos = { x: 0, y: 0 }
  private lastClick = 0

  onModeChange?: (inside: boolean) => void

  constructor({ container }: DomeOptions) {
    this.container = container

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.setSize(container.clientWidth, container.clientHeight)
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.05
    container.appendChild(this.renderer.domElement)

    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color('#01030a')

    this.camera = new THREE.PerspectiveCamera(
      55,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.5,
      4000,
    )
    this.camera.position.set(0, 42, CAMERA_R)

    this.controls = new OrbitControls(this.camera, this.renderer.domElement)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.06
    this.controls.minDistance = 30
    this.controls.maxDistance = CAMERA_R * 1.6
    this.controls.maxPolarAngle = Math.PI * 0.52
    this.controls.minPolarAngle = 0.08
    this.controls.enablePan = false
    this.controls.target.set(0, 36, 0)

    /* ---------- 穹顶 ---------- */
    this.domeGroup = new THREE.Group()
    this.scene.add(this.domeGroup)

    const domeGeo = buildDomeGeometry()

    // ① 内部夜空：BackSide → 外面透明、里面实心（核心）
    const insideMat = new THREE.MeshBasicMaterial({
      map: createSkyTexture(),
      side: THREE.BackSide,
      depthWrite: false,
    })
    const insideMesh = new THREE.Mesh(domeGeo, insideMat)
    insideMesh.renderOrder = 1
    this.domeGroup.add(insideMesh)

    // ② 外部轮廓：背面描边（正面剔除），让球壳边缘有一圈细亮边
    this.silhouetteMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {
        rimColor: { value: new THREE.Color('#8fd0ff') },
        opacity: { value: 0.55 },
      },
      vertexShader: /* glsl */ `
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 rimColor;
        uniform float opacity;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          float rim = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewDir))), 2.2);
          gl_FragColor = vec4(rimColor * rim, rim * opacity);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    const outline = new THREE.Mesh(domeGeo, this.silhouetteMat)
    outline.renderOrder = 2
    this.domeGroup.add(outline)

    // ③ 外部玻璃壳：FrontSide 半透明 + 六边形纹理
    const shellTex = createShellTexture()
    this.shellMat = new THREE.MeshBasicMaterial({
      map: shellTex,
      transparent: true,
      opacity: 0.16,
      side: THREE.FrontSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    const shell = new THREE.Mesh(domeGeo, this.shellMat)
    shell.renderOrder = 3
    this.domeGroup.add(shell)

    /* ---------- 地面 ---------- */
    const groundTex = createGroundTexture()
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(R, 96),
      new THREE.MeshBasicMaterial({ map: groundTex }),
    )
    ground.rotation.x = -Math.PI / 2
    ground.position.y = 0.02
    this.scene.add(ground)

    // 球底基座光圈
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(R * 0.995, R * 1.02, 128),
      new THREE.MeshBasicMaterial({
        color: '#6fb8ff',
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    )
    ring.rotation.x = -Math.PI / 2
    ring.position.y = 0.05
    this.scene.add(ring)

    /* ---------- 外部星空（与内部贴图星星叠加，强化透视感） ---------- */
    const starTex = glowTexture()
    const starCount = 700
    const starGeo = new THREE.BufferGeometry()
    const pos = new Float32Array(starCount * 3)
    for (let i = 0; i < starCount; i++) {
      // 半球壳外的随机点（距离 220~900）
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(1 - Math.random() * 0.9) // 上半球为主
      const d = 220 + Math.random() * 680
      pos[i * 3] = Math.sin(phi) * Math.cos(theta) * d
      pos[i * 3 + 1] = Math.cos(phi) * d * 0.9
      pos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * d
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    this.starField = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({
        size: 9,
        map: starTex,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true,
        color: '#cfe4ff',
      }),
    )
    this.scene.add(this.starField)

    /* ---------- 内部元素：日出太阳 + 漂浮星尘（只属于内部，在 BackSide 里面） ---------- */
    this.insideGroup = new THREE.Group()
    this.scene.add(this.insideGroup)

    this.sunGlowMat = new THREE.SpriteMaterial({
      map: starTex,
      color: '#ffb060',
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    const sunGlow = new THREE.Sprite(this.sunGlowMat)
    sunGlow.position.set(48, 16, 30)
    sunGlow.scale.setScalar(70)
    this.insideGroup.add(sunGlow)

    this.sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(5.5, 48),
      new THREE.MeshBasicMaterial({ color: '#ffe2b0' }),
    )
    this.sunDisc.position.copy(sunGlow.position)
    this.sunDisc.lookAt(0, 0, 0)
    this.insideGroup.add(this.sunDisc)

    // 漂浮星尘：内部天空漫游的小光点
    const sparkCount = 260
    const sparkGeo = new THREE.BufferGeometry()
    const sp = new Float32Array(sparkCount * 3)
    const sparkSeed: number[] = []
    for (let i = 0; i < sparkCount; i++) {
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(Math.random()) // 上半球
      const d = 22 + Math.random() * 70
      sp[i * 3] = Math.sin(phi) * Math.cos(theta) * d
      sp[i * 3 + 1] = Math.max(2, Math.cos(phi) * d * 0.75)
      sp[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * d
      sparkSeed.push(Math.random() * 10)
    }
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3))
    this.sparkleField = new THREE.Points(
      sparkGeo,
      new THREE.PointsMaterial({
        size: 3.2,
        map: starTex,
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true,
        color: '#9fd0ff',
      }),
    )
    this.insideGroup.add(this.sparkleField)
    this._sparkSeeds = sparkSeed

    /* ---------- 交互 ---------- */
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown)
    this.renderer.domElement.addEventListener('pointerup', this.onPointerUp)
    this.renderer.domElement.addEventListener('dblclick', this.onDblClick)
  }

  private _sparkSeeds: number[] = []

  /* ---------------- 事件 ---------------- */

  private onPointerDown = (e: PointerEvent) => {
    this.downPos = { x: e.clientX, y: e.clientY }
    this.tween = null
  }

  private onPointerUp = (e: PointerEvent) => {
    const dx = e.clientX - this.downPos.x
    const dy = e.clientY - this.downPos.y
    if (Math.hypot(dx, dy) < 6) {
      const now = performance.now()
      if (now - this.lastClick < 350) this.toggleView()
      this.lastClick = now
    }
  }

  private onDblClick = () => this.toggleView()

  /* ---------------- 视角切换 ---------------- */

  toggleView() {
    this.setInside(!this.inside)
  }

  private setInside(inside: boolean) {
    this.inside = inside
    this.onModeChange?.(inside)

    if (inside) {
      this.tween = {
        from: this.camera.position.clone(),
        to: new THREE.Vector3(0, EYE, 38),
        start: performance.now(),
        dur: 1100,
      }
      this.controls.minDistance = 0.001
      this.controls.maxDistance = 98
      this.controls.maxPolarAngle = Math.PI * 0.62
      this.controls.target.set(0, 8, -60)
    } else {
      this.tween = {
        from: this.camera.position.clone(),
        to: new THREE.Vector3(0, 42, CAMERA_R),
        start: performance.now(),
        dur: 1100,
      }
      this.controls.minDistance = 30
      this.controls.maxDistance = CAMERA_R * 1.6
      this.controls.maxPolarAngle = Math.PI * 0.52
      this.controls.target.set(0, 36, 0)
    }
  }

  /* ---------------- 渲染循环 ---------------- */

  start() {
    const loop = () => {
      if (this.disposed) return
      this.raf = requestAnimationFrame(loop)
      const now = performance.now()
      const dt = 0.016

      // 相机过渡
      if (this.tween) {
        const t = Math.min(1, (now - this.tween.start) / this.tween.dur)
        const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2 // easeInOutQuad
        this.camera.position.lerpVectors(this.tween.from, this.tween.to, e)
        if (t >= 1) this.tween = null
      }

      // 星空缓慢旋转
      this.time += dt
      this.starField.rotation.y += dt * 0.004
      this.sparkleField.rotation.y += dt * 0.012

      // 星尘轻微漂浮
      const attr = this.sparkleField.geometry.getAttribute('position') as THREE.BufferAttribute
      const arr = attr.array as Float32Array
      for (let i = 0; i < this._sparkSeeds.length; i++) {
        const s = this._sparkSeeds[i] ?? 0
        arr[i * 3 + 1] = (arr[i * 3 + 1] ?? 0) + Math.sin(this.time * 0.6 + s) * 0.004
      }
      attr.needsUpdate = true

      // 太阳呼吸
      const pulse = 0.75 + Math.sin(this.time * 1.4) * 0.12
      this.sunGlowMat.opacity = pulse
      this.sunDisc.scale.setScalar(0.94 + Math.sin(this.time * 1.4) * 0.05)

      // 外部壳 / 描边呼吸
      this.shellMat.opacity = 0.13 + Math.sin(this.time * 0.8) * 0.03
      ;(this.silhouetteMat.uniforms.opacity as { value: number }).value =
        0.5 + Math.sin(this.time * 0.9) * 0.1

      this.controls.update()
      this.renderer.render(this.scene, this.camera)
    }
    this.raf = requestAnimationFrame(loop)
  }

  resize() {
    const w = this.container.clientWidth
    const h = Math.max(1, this.container.clientHeight)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(w, h)
  }

  dispose() {
    this.disposed = true
    cancelAnimationFrame(this.raf)
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown)
    this.renderer.domElement.removeEventListener('pointerup', this.onPointerUp)
    this.renderer.domElement.removeEventListener('dblclick', this.onDblClick)
    this.controls.dispose()
    this.scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh
      if (mesh.geometry) mesh.geometry.dispose()
      const mat = mesh.material as THREE.Material | THREE.Material[] | undefined
      if (Array.isArray(mat)) mat.forEach((m) => m.dispose())
      else mat?.dispose()
    })
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }
}
