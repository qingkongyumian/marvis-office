<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { Application } from 'pixi.js'
import GUI from 'lil-gui'
import pageLoadingUrl from './assets/img/page-loading.webp'
import { useAnimation } from './hooks/useAnimation'
import { useScene } from './hooks/useScene'
import { useSprite } from './hooks/useSprite'
import { useMulticaSync } from './hooks/useMulticaSync'

const pixiRoot = ref<HTMLDivElement | null>(null)
const loadingProgress = ref(0)
const isLoading = ref(true)
const isSidebarOpen = ref(false)
const isRestarting = ref(false)
const showLogsModal = ref(false)
const daemonLogs = ref('')
let app: Application | null = null
let resizeHandler: (() => void) | null = null
let resizeObserver: ResizeObserver | null = null
let gui: GUI | null = null
let animationController: ReturnType<typeof useAnimation> | null = null
let globalScene: ReturnType<typeof useScene>['createScene'] extends (...args: any[]) => Promise<infer U> ? U : any;

const { issues } = useMulticaSync((issue, eventName) => {
  if (globalScene && issue.status === 'in_progress') {
    // 强制触发打字动画
    globalScene.officeOrchestrator.workstation.main.person.play('working')
    globalScene.officeOrchestrator.workstation.main.screen.play('fc_screen_working_main')
  } else if (globalScene && issue.status === 'done') {
    globalScene.officeOrchestrator.workstation.main.person.play('sleeping')
  }
})

async function restartDaemon() {
  try {
    isRestarting.value = true
    await fetch('http://localhost:8081/api/v1/daemon/restart', { method: 'POST' })
    alert('Daemon 重启成功！')
  } catch (e) {
    alert('重启失败: ' + String(e))
  } finally {
    isRestarting.value = false
  }
}

async function showDaemonLogs() {
  try {
    const res = await fetch('http://localhost:8081/api/v1/daemon/logs')
    daemonLogs.value = await res.text()
    showLogsModal.value = true
  } catch (e) {
    alert('获取日志失败: ' + String(e))
  }
}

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
  globalScene = scene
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
  <div class="drvis-container">
    <!-- Left Panel: Fullscreen PixiJS Scene -->
    <main class="app-panel">
      <div ref="pixiRoot" class="pixi-panel"></div>
      <div v-if="isLoading" class="page-loading" role="status" aria-label="Loading scene">
        <img class="page-loading__image" :src="pageLoadingUrl" alt="" />
        <div class="page-loading__bar" aria-hidden="true">
          <div class="page-loading__progress" :style="{ width: `${loadingProgress}%` }"></div>
        </div>
      </div>
    </main>

    <!-- Sidebar Toggle Button -->
    <button class="sidebar-toggle" @click="isSidebarOpen = !isSidebarOpen" :class="{ 'is-open': isSidebarOpen }">
      <svg v-if="!isSidebarOpen" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>
      <svg v-else xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>
    </button>

    <!-- Right Panel: The Dashboard Drawer -->
    <aside class="drvis-sidebar" :class="{ 'is-open': isSidebarOpen }">
      <!-- Header inside sidebar -->
      <header class="drvis-sidebar-header">
        <h1>Marvis 办公室</h1>
        <div class="status-badge">在线</div>
      </header>
      <!-- Input Area -->
      <div class="input-section">
        <textarea class="task-input" placeholder="请整理当前项目并给出后续开发建议"></textarea>
        <div class="button-group">
          <button class="btn">启动真实任务</button>
          <button class="btn">启动模拟任务</button>
          <button class="btn btn-outline">重置</button>
        </div>
        <div class="status-text">已有任务执行中，请稍后再试</div>
      </div>

      <!-- Daemon Control Area -->
      <div class="daemon-section" style="padding: 16px;">
        <h3 style="margin-bottom: 8px; color: #fff;">运行时控制台 (Daemon)</h3>
        <div class="button-group" style="display: flex; gap: 8px;">
          <button class="btn" style="background: #eab308; color: #000;" @click="restartDaemon" :disabled="isRestarting">
            {{ isRestarting ? '重启中...' : '重启运行时' }}
          </button>
          <button class="btn btn-outline" @click="showDaemonLogs">查看运行日志</button>
        </div>
      </div>

      <!-- Stats Area -->
      <div class="stats-section">
        <div class="stat-card">
          <div class="stat-title">今日消耗</div>
          <div class="stat-value">0 <span class="stat-unit">Token</span></div>
        </div>
        <div class="stat-card stat-card-green">
          <div class="stat-title">剩余额度</div>
          <div class="stat-value">10,000,000 <span class="stat-unit">Token</span></div>
        </div>
      </div>
      <div class="progress-bar-container">
        <div class="progress-labels">
          <span>日上限 10,000,000</span>
          <span>已用 0.00%</span>
        </div>
        <div class="progress-track"><div class="progress-fill"></div></div>
      </div>

      <!-- Task Counters -->
      <div class="counters-section">
        <div class="counter-box">
          <div class="counter-num">{{ issues.filter(i => i.status === 'in_progress').length }}</div>
          <div class="counter-label">进行中</div>
        </div>
        <div class="counter-box">
          <div class="counter-num">{{ issues.filter(i => i.status === 'done').length }}</div>
          <div class="counter-label">已完成</div>
        </div>
        <div class="counter-box">
          <div class="counter-num">{{ issues.length }}</div>
          <div class="counter-label">总计</div>
        </div>
      </div>

      <!-- Task Logs -->
      <div class="logs-section">
        <h3>任务日志</h3>
        <div class="log-list">
          <div v-for="issue in issues.slice().reverse()" :key="issue.id" class="log-item">
            <span class="log-agent">[{{ issue.assignee || 'System' }}]</span>
            <span class="log-action" :class="issue.status">{{ issue.status }}</span>
            <span class="log-desc">{{ issue.title }}</span>
          </div>
          <div v-if="issues.length === 0" class="log-empty">暂无任务日志</div>
        </div>
      </div>
    </aside>

    <!-- Logs Modal -->
    <div v-if="showLogsModal" class="logs-modal" @click="showLogsModal = false">
      <div class="logs-modal-content" @click.stop>
        <div class="logs-modal-header">
          <h3>Daemon 运行日志</h3>
          <button class="close-btn" @click="showLogsModal = false">×</button>
        </div>
        <pre class="logs-modal-body">{{ daemonLogs }}</pre>
      </div>
    </div>
  </div>
</template>

<style>
/* ... existing styles ... */
.logs-modal {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background: rgba(0, 0, 0, 0.6);
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
}
.logs-modal-content {
  background: #1e1e1e;
  border: 1px solid #333;
  border-radius: 8px;
  width: 80%;
  max-width: 800px;
  height: 70vh;
  display: flex;
  flex-direction: column;
}
.logs-modal-header {
  padding: 16px;
  border-bottom: 1px solid #333;
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: #fff;
}
.close-btn {
  background: none;
  border: none;
  color: #888;
  font-size: 24px;
  cursor: pointer;
}
.close-btn:hover {
  color: #fff;
}
.logs-modal-body {
  padding: 16px;
  overflow-y: auto;
  color: #a3e635;
  font-family: monospace;
  font-size: 14px;
  flex: 1;
  margin: 0;
  white-space: pre-wrap;
}
</style>

<style scoped>
/* Base Styles for Drvis Layout */
.drvis-container {
  width: 100vw;
  height: 100vh;
  background-color: #f7f7f7;
  font-family: 'Inter', system-ui, -apple-system, sans-serif;
  overflow: hidden;
  position: relative;
}

/* Sidebar Header */
.drvis-sidebar-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
  position: relative;
  background: #1f2937;
  padding: 16px 20px;
  border-radius: 8px;
  box-shadow: 0 4px 6px rgba(0,0,0,0.1);
}

.drvis-sidebar-header h1 {
  color: #ffffff;
  margin: 0;
  font-size: 18px;
  font-weight: bold;
}

.status-badge {
  background: #10b981;
  color: white;
  padding: 4px 10px;
  border-radius: 20px;
  font-weight: bold;
  font-size: 11px;
}

/* Fullscreen Left Panel */
.app-panel {
  position: absolute;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  z-index: 10;
}

.pixi-panel {
  width: 100%;
  height: 100%;
}

/* Sidebar Toggle Button */
.sidebar-toggle {
  position: absolute;
  right: 24px;
  top: 24px;
  width: 48px;
  height: 48px;
  border-radius: 24px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
  z-index: 30;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #1f2937;
  transition: all 0.2s ease-in-out;
}

.sidebar-toggle:hover {
  background: #f3f4f6;
  transform: scale(1.05);
}

.sidebar-toggle.is-open {
  right: 344px; /* 320px sidebar + 24px margin */
}

/* Right Sidebar Drawer */
.drvis-sidebar {
  position: absolute;
  right: 0;
  top: 0;
  width: 320px;
  height: 100vh;
  background: #f8fafc;
  display: flex;
  flex-direction: column;
  padding: 24px 16px;
  box-sizing: border-box;
  gap: 16px;
  border-left: 1px solid #e2e8f0;
  z-index: 25;
  transform: translateX(100%);
  transition: transform 0.2s ease-in-out;
  overflow-y: auto;
}

.drvis-sidebar.is-open {
  transform: translateX(0);
}

/* Input Section */
.input-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.task-input {
  width: 100%;
  height: 60px;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  padding: 8px;
  resize: none;
  font-family: inherit;
  font-size: 12px;
  box-sizing: border-box;
  outline: none;
}

.task-input:focus {
  border-color: #10b981;
}

.button-group {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.btn {
  flex: 1;
  padding: 6px 8px;
  border: 1px solid #e2e8f0;
  border-radius: 4px;
  background: #ffffff;
  cursor: pointer;
  font-weight: 500;
  font-size: 12px;
  color: #374151;
  transition: all 0.2s;
  white-space: nowrap;
}

.btn:hover { background: #f9fafb; }
.btn-outline { background: #f3f4f6; border-color: transparent; }

.status-text {
  color: #10b981;
  font-size: 12px;
  font-weight: 500;
}

/* Stats Section */
.stats-section {
  display: flex;
  gap: 8px;
}

.stat-card {
  flex: 1;
  background: #ffffff;
  padding: 12px;
  border-radius: 6px;
  border: 1px solid #e2e8f0;
}

.stat-card-green {
  border-color: #10b981;
}

.stat-title {
  color: #6b7280;
  font-size: 11px;
  margin-bottom: 4px;
}

.stat-value {
  font-size: 18px;
  font-weight: bold;
  color: #1f2937;
}

.stat-card-green .stat-value {
  color: #10b981;
}

.stat-unit {
  font-size: 10px;
  color: #9ca3af;
  font-weight: normal;
}

/* Progress */
.progress-bar-container {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.progress-labels {
  display: flex;
  justify-content: space-between;
  font-size: 10px;
  color: #9ca3af;
}

.progress-track {
  height: 4px;
  background: #e5e7eb;
  border-radius: 2px;
  overflow: hidden;
}

.progress-fill {
  width: 0%;
  height: 100%;
  background: #10b981;
}

/* Counters */
.counters-section {
  display: flex;
  background: #ffffff;
  border-radius: 6px;
  border: 1px solid #e2e8f0;
  padding: 12px 0;
}

.counter-box {
  flex: 1;
  text-align: center;
  border-right: 1px solid #e2e8f0;
}

.counter-box:last-child { border-right: none; }

.counter-num {
  font-size: 18px;
  font-weight: bold;
  color: #1f2937;
}

.counter-label {
  font-size: 11px;
  color: #6b7280;
  margin-top: 2px;
}

/* Logs */
.logs-section {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.logs-section h3 {
  font-size: 14px;
  margin: 0 0 8px 0;
  color: #1f2937;
}

.log-list {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-right: 4px;
}

.log-item {
  background: #ffffff;
  padding: 8px;
  border-radius: 4px;
  font-size: 11px;
  border: 1px solid #e2e8f0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.log-empty {
  text-align: center;
  color: #9ca3af;
  padding: 20px 0;
  font-size: 12px;
}

.log-agent {
  font-weight: 600;
  color: #4b5563;
}

.log-action {
  font-weight: 500;
  display: inline-block;
  padding: 2px 4px;
  border-radius: 2px;
  font-size: 10px;
  width: fit-content;
}

.log-action.done { background: #d1fae5; color: #065f46; }
.log-action.in_progress { background: #dbeafe; color: #1e40af; }
.log-action.todo { background: #f3f4f6; color: #374151; }

.log-desc {
  color: #6b7280;
  line-height: 1.4;
}

/* Original Loading Styles */
.page-loading {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: #f7f7f7;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  z-index: 10;
}
.page-loading__image { width: 120px; height: 120px; margin-bottom: 20px; }
.page-loading__bar { width: 200px; height: 4px; background: #e5e7eb; border-radius: 2px; overflow: hidden; }
.page-loading__progress { height: 100%; background: #3b82f6; transition: width 0.3s ease; }
</style>
