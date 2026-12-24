

import { createApp } from 'vue'
import App from './App.vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Pane } from 'tweakpane';
const textureBasePath = `${import.meta.env.BASE_URL}tatic/texturts/`
const sunTextureUrl = `${textureBasePath}taiyang.png`
const taikongTextureUrl = `${textureBasePath}image.png`
import { positionLocal } from 'three/tsl';

createApp(App).mount('#app')

const loader = new THREE.TextureLoader()
const textureCache = new Map<string, THREE.Texture>()

// 2. 循环里直接按名称从 public 目录加载
function loadMapByName(name: string) {
  if (textureCache.has(name)) return textureCache.get(name)!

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

const pane = new Pane();
// 创建3D场景对象Scene
const scene = new THREE.Scene();


// 创建球体
const Sphere = new THREE.SphereGeometry(1, 32, 32)


const taiyangcaizhi = loader.load(
  sunTextureUrl,
  (texture) => {
    texture.colorSpace = THREE.SRGBColorSpace
    console.log('贴图加载完成:', texture.image.width, texture.image.height)
  },
  undefined,
  (err) => {
    console.error('贴图加载失败:', err)
  }
)
//创建太阳的材质（颜色）
const sunBasicMaterial = new THREE.MeshBasicMaterial({
  map: taiyangcaizhi
})

const mesh = new THREE.Mesh(Sphere, sunBasicMaterial)
mesh.scale.setScalar(5)
const sunLight = new THREE.PointLight(0xfff2d6, 2.2, 0, 0)
// 参数：(颜色, 强度, 距离 0=无限, 衰减 decay)
// 说明：你的外侧行星已经拉到 ~118，新版默认 decay=2 会衰减得非常快；
// 演示阶段用 decay=0 最稳，若想用物理衰减则需把强度拉到几千甚至上万。
mesh.add(sunLight)

const hemiLight = new THREE.HemisphereLight(0x9bb8ff, 0x1a1d29, 1)
scene.add(hemiLight)

scene.add(mesh)



// 设置相机
const camera = new THREE.PerspectiveCamera(
  35,
  window.innerWidth / window.innerHeight,
  0.1,
  400
)

camera.position.z = 100
camera.position.y = 5



camera.position.set(0, 100, 100)

const canvas = document.querySelector('canvas')

const renderer = new THREE.WebGLRenderer({
  canvas: canvas,
  antialias: true
})

// 设置轨道控制器
const controls = new OrbitControls(camera, canvas)

controls.enableDamping = true
controls.maxDistance = 200
controls.minDistance = 20



const planets = [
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


const dep = (mesh, arr) => {
  return arr.map(item => {
    //1.球已经创建了 共用一个
    //2.材质 这个是不发光 有阴影
    const caizhi = new THREE.MeshStandardMaterial({
      map: loadMapByName(item.material),
      color: 0xffffff, // 不要用深色乘算
      roughness: 0.8,
      metalness: 0.0,
    })
    // 3 创建组合
    const qiu = new THREE.Mesh(Sphere, caizhi)


    // 设置距离
    qiu.position.x = item.distance

    // 设置大小
    qiu.scale.setScalar(item.radius)

    mesh.add(qiu)
    let moon = []
    if (item.moon && item.moon.length > 0) {
      moon = dep(qiu, item.moon)
    }

    return {
      ...item,
      mesh: qiu,
      moon: moon
    }
  });

}

const xuanzhuan = (arr, elapsedTime = 0) => {

  if (!Array.isArray(arr)) return
  arr.forEach((item) => {
    if (!item?.mesh) return
    item.mesh.rotation.y += 0.01 * item.speed
    const angle = elapsedTime * item.speed * 0.2
    item.mesh.position.x = Math.sin(angle) * item.distance
    item.mesh.position.z = Math.cos(angle) * item.distance
    if (item.moon?.length) {
      xuanzhuan(item.moon, elapsedTime)
    }
  })
}



const arr = dep(scene, planets)

//设置光源

// const ambientLight = new THREE.AmbientLight(0xffffff,0.5)

// const bg = loader.load(taikongTextureUrl,(texture)=>{
//     texture.colorSpace = THREE.SRGBColorSpace
//     console.log("背景加载完成");

// },undefined,err=>{
//    console.error('贴图加载失败:', err)
// })

const bgloader = new THREE.CubeTextureLoader().setPath(`${textureBasePath}bg-map/`)
const cubeTexture = await bgloader.loadAsync([
  'px.png', 'nx.png', 'py.png', 'ny.png', 'pz.png', 'nz.png'
]);

scene.background = cubeTexture


// // 自动旋转
// controls.autoRotate = true
renderer.setSize(window.innerWidth, window.innerHeight)


const maxpixel = Math.min(window.devicePixelRatio, 3)
renderer.setPixelRatio(maxpixel)


window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth, window.innerHeight)
})

const tack = new THREE.Timer()
tack.connect(document)



const renderLoops = (timestamp) => {
  tack.update(timestamp)
  const elapsedTime = tack.getElapsed()
  // xuanzhuan(arr)
  xuanzhuan(arr, elapsedTime)

  controls.update()
  renderer.render(scene, camera)
  window.requestAnimationFrame(renderLoops)

}

renderLoops()







