# Marvis Office 2D Demo

这是一个基于 Vue 3、TypeScript、Vite 和 PixiJS 实现的 2D AI Agent 协同工作场景 Demo。

我是在看到 [Marvis](https://marvis.qq.com/) 官网里 AI Agent 们在 2D 办公室中协同工作的界面后，觉得这种“把抽象的 Agent 协作流程可视化成办公室动画”的表达方式很有意思，所以做了这个前端学习与技术实验项目。

![Marvis Office preview](review.gif)

## 项目定位

本项目不是 Marvis 官方项目，也不代表腾讯或 Marvis 团队。本项目只用于前端技术学习、PixiJS 动画实践、AI Agent 协同界面表达方式探索。

为了规避误解和潜在风险，请注意：

- 本项目是个人学习 Demo，不是官方复刻版、商业产品或可替代服务。
- 项目名称、界面概念与动画表达受 Marvis 官网 2D Agent 协作界面启发。
- 请不要将本项目包装、宣传或分发为 Marvis 官方项目。
- 请不要直接用于商业用途、品牌宣传或任何可能造成来源混淆的场景。
- 如果继续公开发布，建议逐步替换为自制角色、场景、美术资产与项目命名，形成独立原创版本。

## 为什么做这个

传统 AI Agent 协作通常只显示日志、任务列表或对话流，理解起来偏抽象。Marvis 官网中的 2D 办公室表达把不同 Agent 的分工、移动、等待、交流、执行任务等行为变成了可见动画，这种方式很直观，也很有趣。

这个项目主要想验证几个想法：

- 能不能用 PixiJS 做一个轻量的 2D Agent 办公室场景。
- 能不能把不同 Agent 的职责、状态和动作组织成可编排的动画流程。
- 能不能用 Vue 负责页面生命周期，用 PixiJS 负责 canvas 场景渲染。
- 能不能把角色、动作、工位、屏幕动画拆成比较清晰的代码结构，方便后续扩展。

## 技术栈

- Vue 3
- TypeScript
- Vite
- PixiJS
- `@tweenjs/tween.js`
- `lil-gui`

## 功能概览

- 全屏 2D 办公室 canvas 场景。
- 多个 Agent 工位与角色展示。
- Agent 动作、移动、交流、屏幕状态和特效动画。
- 基于角色配置的围巾颜色替换。
- 加载页与加载进度。
- 本地 debug 模式，可显示调试面板和视觉参考线。

## 快速开始

```bash
npm ci
npm run dev
```

如果你和 Codex 或其他协作者同时开发，请先确认项目是否已经在本地运行，避免重复启动多个 dev server。

## 常用命令

```bash
npm run typecheck
npm run build
npm run dev
npm run preview
```

- `npm run typecheck`：执行 Vue 和 TypeScript 类型检查。
- `npm run build`：类型检查并构建生产版本。
- `npm run dev`：启动 Vite 开发服务器。
- `npm run preview`：本地预览生产构建结果。

## 项目结构

```text
src/
  App.vue                    Vue 生命周期、Pixi 初始化、加载页
  main.ts                    Vue 应用入口
  style.css                  全屏布局和加载页样式
  assets/
    agent/                   Agent 动作、角色配置、spritesheet 元数据
    img/                     办公室、工位、加载页等图片资源
  hooks/
    useScene.ts              Pixi 场景创建、资源加载、响应式布局
    useWorkstation.ts        工位、屏幕、特效控制器
    usePerson.ts             角色动作层、移动、视觉锚点
    useActionTextures.ts     动作贴图加载、缓存、颜色替换
    useOfficeOrchestrator.ts 动画编排 API
    useAnimation.ts          主要动画流程
```

## 核心代码阅读顺序

建议按这个顺序读：

1. `src/App.vue`：理解 Vue 如何创建和销毁 Pixi 应用。
2. `src/hooks/useScene.ts`：理解整个办公室场景如何被组装。
3. `src/assets/agent/roles.ts`：理解每个 Agent 的角色信息、位置、工位和配色。
4. `src/assets/agent/index.ts`：理解动作名称、动作分组、图层和 spritesheet 映射。
5. `src/hooks/usePerson.ts`：理解角色动作播放、移动和视觉锚点。
6. `src/hooks/useWorkstation.ts`：理解工位、屏幕和特效如何组合。
7. `src/hooks/useOfficeOrchestrator.ts` 和 `src/hooks/useAnimation.ts`：理解动画流程如何被编排。

## Debug 模式

在浏览器控制台中执行：

```js
localStorage.setItem('debug', '1')
```

刷新页面后会启用 `lil-gui` 调试面板和视觉辅助线。

关闭 debug：

```js
localStorage.removeItem('debug')
```

## 开发说明

- 新增动作时，需要在 `src/assets/agent/index.ts` 中登记动作名，并补充对应的 `@2x.webp` 和 `@2x.webp.json` 文件。
- 修改角色名称、简介、技能、工位、配色时，优先看 `src/assets/agent/roles.ts`。
- 修改主要动画流程时，优先看 `src/hooks/useAnimation.ts`。
- 修改场景布局、工位排列、信息面板时，优先看 `src/hooks/useScene.ts`。
- 修改动作播放、角色移动、视觉锚点时，优先看 `src/hooks/usePerson.ts`。

## 进一步规范化建议

如果后续准备长期公开维护，建议继续做这些事：

- 替换为完全自制的角色、美术和场景资源。
- 改成一个不容易与 Marvis 官方混淆的项目名。
- 增加明确的开源协议文件，例如 MIT License。
- 增加单元测试或基础的视觉回归检查。
- 将动画流程抽象成可配置脚本，减少硬编码坐标。

## 免责声明

本项目仅用于个人学习和技术研究。Marvis 及相关商标、品牌、设计资产归其权利方所有。本项目与 Marvis 官方、腾讯或任何相关主体没有从属、授权、合作或背书关系。
