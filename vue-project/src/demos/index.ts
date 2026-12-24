import { defineAsyncComponent, type Component } from 'vue'

export interface DemoItem {
  id: string
  title: string
  subtitle: string
  description: string
  tags: string[]
  cover: string
  component: Component
}

export const demos: DemoItem[] = [
  {
    id: 'solar-system',
    title: '太阳系',
    subtitle: 'Solar System',
    description:
      '基于 Three.js 构建的 3D 太阳系场景，包含太阳、八大行星及其卫星的自转与公转、星空天空盒及轨道相机交互。',
    tags: ['Three.js', 'OrbitControls', 'CubeTexture'],
    cover: `${import.meta.env.BASE_URL}tatic/texturts/taiyang.png`,
    component: defineAsyncComponent(() => import('./solar-system/SolarSystemDemo.vue')),
  },
]
