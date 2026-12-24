

import { createApp } from 'vue'
import App from './App.vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';



// 创建3D场景对象Scene
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x181c24)

const camere = new THREE.PerspectiveCamera(75, window.innerWidth/window.innerHeight,0,100)

camere.position.z = 5

scene.add(camere)

//创建一个长方体几何对象Geometry
const geometry = new THREE.BoxGeometry(1, 1, 1); 

// 创建一个圆柱体对象
const cylinder = new THREE.CylinderGeometry(10,10,10);

// 创建一个球形
const Sphere = new THREE.SphereGeometry(10,10);


// 创建材质
const material = new THREE.MeshBasicMaterial({
    color: 0xff0000,//0xff0000设置材质颜色为红色
}); 

// 两个参数分别为几何体geometry、材质material
const mesh = new THREE.Mesh(geometry, material); //网格模型对象Mesh

//设置网格模型在三维空间中的位置坐标，默认是坐标原点
// mesh.position.set(1,1,1);


scene.add(mesh); 



const renderer = new THREE.WebGLRenderer({ antialias: true })
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.domElement.style.cssText = 'position:fixed;inset:0;z-index:0;pointer-events:none;'
document.body.appendChild(renderer.domElement)

camere.lookAt(mesh.position)
renderer.render(scene, camere)

createApp(App).mount('#app')
