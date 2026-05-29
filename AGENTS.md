# Codex 项目指南

这份文件用于帮助 Codex agent 快速理解 Marvis Office 的项目规则、代码结构和安全开发方式。

## 协作规则

- 除非用户明确要求，不要启动项目、开发服务器、预览服务器或任何长期运行的本地进程。
- 默认用户可能已经在本地运行了项目。重复启动服务可能造成多个实例并存，带来混乱。
- 如果需要做视觉验证，先询问用户当前已有的本地 URL，或先请求允许再启动服务器。
- 构建、类型检查和测试这类会自动退出的命令可以按需运行。
- 保留用户已有改动。不要回滚和当前任务无关的 dirty worktree 变更。

## 项目概览

Marvis Office 是一个 Vue 3 + TypeScript + Vite 项目，用 PixiJS 渲染 2D 办公室场景。Vue 负责页面生命周期和加载 UI，PixiJS 负责 canvas、精灵、场景布局和动画播放。

项目灵感来自 Marvis 官网中 AI Agent 协同工作的 2D 界面。当前项目是个人学习和技术实验 Demo，不是 Marvis 官方项目。

## 常用命令

```bash
npm ci
npm run typecheck
npm run build
```

只有在用户明确允许时才运行：

```bash
npm run dev
npm run preview
```

## 阅读入口

- `src/App.vue`：应用生命周期、Pixi 初始化、加载进度、resize observer、销毁清理。
- `src/hooks/useScene.ts`：场景图、共享资源加载、角色信息面板、响应式布局。
- `src/hooks/useWorkstation.ts`：工位组合、屏幕动画、特效动画。
- `src/hooks/usePerson.ts`：角色 body/scarf 图层、移动工具、视觉锚点。
- `src/hooks/useOfficeOrchestrator.ts`：高层动画编排 API。
- `src/hooks/useAnimation.ts`：可见动画时间线和循环动画。
- `src/assets/agent/index.ts`：Agent 动作名、动作分组、图层元数据、spritesheet 路径。
- `src/assets/agent/roles.ts`：角色文案、位置、工位类型、围巾颜色、头像裁剪区域。

## 开发建议

- 优先沿用现有 hook/controller 模式，不要轻易增加全局状态。
- 新增动画行为时，优先放在 `useAnimation.ts`；只有需要复用的底层能力才抽到 controller。
- 角色数据放在 `roles.ts`，不要把角色文案或位置硬编码到动画脚本中。
- 新增动作时，需要更新 `agentActionNames`、角色动作列表，并提供对应的 `@2x.webp` 和 `@2x.webp.json` 文件。
- 替换 Pixi sprite 时，要移除并销毁旧 sprite，避免 GPU 资源泄漏。
- 新增 timer 或动画循环时，确保 Vue unmount 时可以停止。
- 保持全屏 canvas 布局，不要假设固定浏览器视口尺寸。
- README 中已经说明项目来源和非官方定位，后续文案要避免造成与 Marvis 官方的混淆。

## 验证方式

代码或类型层面的变更：

```bash
npm run typecheck
```

运行时、导入、资源或构建配置相关变更：

```bash
npm run build
```

视觉变更需要在浏览器中验证时，先询问用户当前运行中的本地 URL，或请求允许后再启动 dev server。

## 相关文档

- `README.md`：公开项目介绍、背景说明和快速开始。
