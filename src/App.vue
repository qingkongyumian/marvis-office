<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { Application } from 'pixi.js'
import GUI from 'lil-gui'
import pageLoadingUrl from './assets/img/page-loading.webp'
import { useAnimation } from './hooks/useAnimation'
import { useScene } from './hooks/useScene'
import { useSprite } from './hooks/useSprite'

const pixiRoot = ref<HTMLDivElement | null>(null)
const loadingProgress = ref(0)
const isLoading = ref(true)

let app: Application | null = null
let resizeHandler: (() => void) | null = null
let resizeObserver: ResizeObserver | null = null
let gui: GUI | null = null
let animationController: ReturnType<typeof useAnimation> | null = null
const debugSpriteBoundsColor = 0x8fb8ff

function isDebugEnabled(): boolean {
  return window.localStorage.getItem('debug') === '1'
}

function setLoadingProgress(value: number): void {
  loadingProgress.value = Math.max(loadingProgress.value, Math.min(100, Math.round(value)))
}

function waitForNextFrame(): Promise<void> {
  return new Promise((resolve) => {
    window.requestAnimationFrame(() => resolve())
  })
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms)
  })
}

onMounted(async () => {
  const mountNode = pixiRoot.value

  if (!mountNode) {
    return
  }

  if (isDebugEnabled()) {
    gui = new GUI({ title: 'Sprite Controls', width: 300 })
    gui.close()
  }

  const debugGui = gui ?? undefined
  const spriteFactory = useSprite({ debugBoundsColor: debugSpriteBoundsColor, gui: debugGui })
  
  async function switchMachine(machineId: string) {
    if (!app) return;
    isLoading.value = true;
    setLoadingProgress(0);
    animationController?.stop();
    app.ticker.stop();
    
    // Smoothly animate the loading progress over ~800ms
    await new Promise<void>((resolve) => {
      const startTime = performance.now();
      const duration = 800;
      
      function tick(now: number) {
        const elapsed = now - startTime;
        const rawProgress = Math.min(elapsed / duration, 1);
        // Easing function (easeOutQuad)
        const progress = rawProgress * (2 - rawProgress);
        
        setLoadingProgress(progress * 100);
        
        if (rawProgress < 1) {
          window.requestAnimationFrame(tick);
        } else {
          resolve();
        }
      }
      window.requestAnimationFrame(tick);
    });
    
    app.ticker.start();
    await animationController?.init();
    await wait(200); // Give it a tiny pause at 100% before disappearing
    isLoading.value = false;
  }

  const { createScene, layoutScene } = useScene({
    gui: debugGui,
    spriteFactory,
    onLoadProgress: (progress) => setLoadingProgress(12 + progress * 70),
    onSwitchMachine: switchMachine,
  })

  app = new Application()
  await app.init({
    antialias: true,
    background: '#f7f7f7',
    width: mountNode.clientWidth,
    height: mountNode.clientHeight,
    resolution: window.devicePixelRatio || 1,
    autoDensity: true,
  })
  setLoadingProgress(12)

  mountNode.appendChild(app.canvas)

  const scene = await createScene()
  animationController = useAnimation(scene.officeOrchestrator)

  await animationController.init()
  setLoadingProgress(92)
  app.stage.addChild(scene.container)

  resizeHandler = () => {
    if (!app) {
      return
    }

    const width = mountNode.clientWidth
    const height = mountNode.clientHeight

    app.renderer.resize(width, height)
    layoutScene(scene, width, height)
  }

  resizeHandler()
  app.render()
  await waitForNextFrame()
  setLoadingProgress(100)
  await wait(1000)
  isLoading.value = false
  resizeObserver = new ResizeObserver(resizeHandler)
  resizeObserver.observe(mountNode)
})

onBeforeUnmount(() => {
  animationController?.stop()
  animationController = null

  resizeObserver?.disconnect()
  resizeObserver = null

  gui?.destroy()
  gui = null

  app?.destroy(true, { children: true, texture: true })
  resizeHandler = null
  app = null
})
</script>

<template>
  <main class="app-panel">
    <div ref="pixiRoot" class="pixi-panel"></div>
    <div v-if="isLoading" class="page-loading" role="status" aria-label="Loading scene">
      <img class="page-loading__image" :src="pageLoadingUrl" alt="" />
      <div class="page-loading__bar" aria-hidden="true">
        <div class="page-loading__progress" :style="{ width: `${loadingProgress}%` }"></div>
      </div>
    </div>
  </main>
</template>
