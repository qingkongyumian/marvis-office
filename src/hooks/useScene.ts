import { Assets, Container, Graphics, Rectangle, Sprite, Spritesheet, Text, Texture } from 'pixi.js'
import type { FederatedPointerEvent } from 'pixi.js'
import type GUI from 'lil-gui'
import agentTextImageUrl from '../assets/img/agent_text@2x.webp'
import agentTextSheet from '../assets/img/agent_text@2x.webp.json'
import teamImageUrl from '../assets/img/ani-marvis-team.jpg'
import workstationImageUrl from '../assets/img/workstation@2x.webp'
import workstationSheet from '../assets/img/workstation@2x.webp.json'
import { agentRoleById, type AgentRoleProfile } from '../assets/agent/roles'
import { useActionTextures } from './useActionTextures'
import { type OfficeOrchestrator, useOfficeOrchestrator } from './useOfficeOrchestrator'
import { type SpriteFactory } from './useSprite'
import { useWorkstation } from './useWorkstation'
import { useKanban } from './useKanban'
import { useMulticaSync } from './useMulticaSync'
import { watch } from 'vue'

const viewportPadding = 0.98
const coordinateGridSize = 100

export const sceneWidth = 1200
export const sceneHeight = 900

type SceneFactoryOptions = {
  gui?: GUI
  onLoadProgress?: (progress: number) => void
  onSwitchMachine?: (machineId: string) => void
  spriteFactory: SpriteFactory
}

type SceneController = {
  container: Container
  viewport: Container
  workstations: OfficeOrchestrator['workstations']
  officeOrchestrator: OfficeOrchestrator
}

type AgentInfoPanel = {
  container: Container
  hide: () => void
  showRole: (role: AgentRoleProfile, x: number, y: number) => void
}

export function useScene({ gui, onLoadProgress, onSwitchMachine, spriteFactory }: SceneFactoryOptions) {
  const textureLoader = useActionTextures()
  let layoutWidth = sceneWidth
  let layoutHeight = sceneHeight

  function reportLoadProgress(progress: number): void {
    onLoadProgress?.(Math.max(0, Math.min(1, progress)))
  }

  function createCoordinateLabel(text: string, x: number, y: number): Text {
    return new Text({
      text,
      style: {
        fill: '#626262',
        fontFamily: 'Arial, Helvetica, sans-serif',
        fontSize: 18,
        fontWeight: '400',
      },
      x,
      y,
    })
  }

  function createCoordinateSystem(): Container {
    const grid = new Container()
    const lines = new Graphics()
    const startX = 0
    const endX = sceneWidth
    const startY = 0
    const endY = sceneHeight

    lines
      .rect(0, 0, sceneWidth, sceneHeight)
      .stroke({ width: 4, color: 0x111111, alpha: 0.35 })

    for (let x = startX; x <= endX; x += coordinateGridSize) {
      lines
        .moveTo(x, startY)
        .lineTo(x, endY)
        .stroke({ width: x === 0 ? 3 : 1, color: x === 0 ? 0x2f6fed : 0xd2d2d2, alpha: x === 0 ? 0.85 : 0.6 })
    }

    for (let y = startY; y <= endY; y += coordinateGridSize) {
      lines
        .moveTo(startX, y)
        .lineTo(endX, y)
        .stroke({ width: y === 0 ? 3 : 1, color: y === 0 ? 0xe24a4a : 0xd2d2d2, alpha: y === 0 ? 0.85 : 0.6 })
    }

    lines
      .circle(0, 0, 8)
      .fill({ color: 0x111111, alpha: 0.9 })

    grid.addChild(lines)

    for (let x = startX; x <= endX; x += coordinateGridSize) {
      const label = createCoordinateLabel(String(x), x + 6, 8)
      grid.addChild(label)
    }

    for (let y = startY; y <= endY; y += coordinateGridSize) {
      if (y === 0) {
        continue
      }

      const label = createCoordinateLabel(String(y), 8, y + 6)
      grid.addChild(label)
    }

    grid.alpha = 0.9
    return grid
  }

  function createTeamIconTexture(teamTexture: Texture, role: AgentRoleProfile): Texture {
    return new Texture({
      source: teamTexture.source,
      frame: new Rectangle(
        role.iconFrame.x,
        role.iconFrame.y,
        role.iconFrame.width,
        role.iconFrame.height,
      ),
    })
  }

  function createAgentInfoPanel(teamTexture: Texture): AgentInfoPanel {
    const panel = new Container()
    const panelScale = 0.8
    const cardWidth = 330
    const cardPadding = 24
    const headerDividerY = 122
    const card = new Graphics()
    const avatarMask = new Graphics()
    const avatar = new Sprite(Texture.EMPTY)
    const title = new Text({
      text: '',
      style: {
        fill: '#2b2b2b',
        fontFamily: 'Arial, Helvetica, sans-serif',
        fontSize: 24,
        fontWeight: '700',
      },
      x: 116,
      y: 34,
    })
    const subtitle = new Text({
      text: '',
      style: {
        fill: '#3f3f3f',
        fontFamily: 'Arial, Helvetica, sans-serif',
        fontSize: 16,
      },
      x: 116,
      y: 68,
    })
    const status = new Text({
      text: '',
      style: {
        fill: '#a7a7a7',
        fontFamily: 'Arial, Helvetica, sans-serif',
        fontSize: 15,
      },
      x: 116,
      y: 93,
    })
    const introLabel = new Text({
      text: '简介:',
      style: {
        fill: '#b8b8b8',
        fontFamily: 'Arial, Helvetica, sans-serif',
        fontSize: 14,
      },
      x: 24,
      y: 150,
    })
    const intro = new Text({
      text: '',
      style: {
        fill: '#333333',
        fontFamily: 'Arial, Helvetica, sans-serif',
        fontSize: 16,
        lineHeight: 22,
        wordWrap: true,
        wordWrapWidth: 282,
      },
      x: 24,
      y: 175,
    })
    const skillsLabel = new Text({
      text: '技能:',
      style: {
        fill: '#b8b8b8',
        fontFamily: 'Arial, Helvetica, sans-serif',
        fontSize: 14,
      },
      x: 24,
      y: 232,
    })
    const skillContainer = new Container()

    function wrapIntroText(value: string, maxLineLength = 17): string {
      const lines: string[] = []

      for (let index = 0; index < value.length; index += maxLineLength) {
        lines.push(value.slice(index, index + maxLineLength))
      }

      return lines.join('\n')
    }

    panel.x = 24
    panel.y = 24
    panel.scale.set(panelScale)
    panel.visible = false
    panel.eventMode = 'static'
    panel.on('pointertap', (event: FederatedPointerEvent) => {
      event.stopPropagation()
    })

    function drawCard(cardHeight: number): void {
      card
        .clear()
        .roundRect(0, 0, cardWidth, cardHeight, 8)
        .fill({ color: 0xffffff, alpha: 0.98 })
        .stroke({ width: 1, color: 0xeeeeee, alpha: 1 })
      card
        .moveTo(cardPadding, headerDividerY)
        .lineTo(cardWidth - cardPadding, headerDividerY)
        .stroke({ width: 1, color: 0xeeeeee, alpha: 1 })
      panel.hitArea = new Rectangle(0, 0, cardWidth, cardHeight)
    }

    avatar.x = 24
    avatar.y = 24
    avatar.width = 80
    avatar.height = 80
    avatarMask.circle(64, 64, 40).fill({ color: 0xffffff })
    avatar.mask = avatarMask

    skillContainer.x = 24

    panel.addChild(card, avatar, avatarMask, title, subtitle, status, introLabel, intro, skillsLabel, skillContainer)

    function layoutSkills(role: AgentRoleProfile): number {
      avatar.texture = createTeamIconTexture(teamTexture, role)
      skillContainer.removeChildren()

      let offsetX = 0
      let offsetY = 0
      let contentHeight = 0

      role.skills.forEach((skill) => {
        const tag = new Container()
        const text = new Text({
          text: skill,
          style: {
            fill: '#a87765',
            fontFamily: 'Arial, Helvetica, sans-serif',
            fontSize: 14,
          },
          x: 8,
          y: 3,
        })
        const background = new Graphics()
        const tagWidth = text.width + 16
        const tagHeight = 24

        if (offsetX + tagWidth > cardWidth - 48) {
          offsetX = 0
          offsetY += tagHeight + 6
        }

        background.roundRect(0, 0, tagWidth, tagHeight, 6).fill({ color: 0xf8f2f0 })
        tag.x = offsetX
        tag.y = offsetY
        tag.addChild(background, text)
        skillContainer.addChild(tag)
        offsetX += tagWidth + 8
        contentHeight = Math.max(contentHeight, offsetY + tagHeight)
      })

      return contentHeight
    }

    function hide(): void {
      panel.visible = false
    }

    function showRole(role: AgentRoleProfile, x: number, y: number): void {
      title.text = role.title
      subtitle.text = role.subtitle
      status.text = `◷ ${role.status}`
      intro.text = wrapIntroText(role.intro)

      skillsLabel.y = intro.y + intro.height + 18
      skillContainer.y = skillsLabel.y + 24

      const skillHeight = layoutSkills(role)
      const cardHeight = skillContainer.y + skillHeight + cardPadding

      drawCard(cardHeight)

      const gap = 12
      const opensLeft = x > layoutWidth / 2
      const nextX = opensLeft ? x - cardWidth - gap : x + gap
      const nextY = y + gap

      panel.x = Math.max(gap, Math.min(nextX, layoutWidth - cardWidth * panelScale - gap))
      panel.y = Math.max(gap, Math.min(nextY, layoutHeight - cardHeight * panelScale - gap))
      panel.visible = true
    }

    return {
      container: panel,
      hide,
      showRole,
    }
  }

  function bindRoleInfo(target: Container, role: AgentRoleProfile, panel: AgentInfoPanel): void {
    const bounds = target.getLocalBounds()

    target.eventMode = 'static'
    target.cursor = 'pointer'
    target.hitArea = new Rectangle(bounds.x, bounds.y, bounds.width, bounds.height)
    target.on('pointertap', (event: FederatedPointerEvent) => {
      event.stopPropagation()
      panel.showRole(role, event.global.x, event.global.y)
    })
  }

  function getAgentNameTextureName(role: AgentRoleProfile): string {
    const textureNames: Record<AgentRoleProfile['id'], string> = {
      main: 'name_main.png',
      apk: 'name_App Agent.png',
      system: 'name_Computer Agent.png',
      browser: 'name_Browser Agent.png',
      file: 'name_File Agent.png',
      search: 'name_Search Agent.png',
    }

    return textureNames[role.id]
  }

  function getAgentNameLabelY(
    role: AgentRoleProfile,
    bounds: Pick<Rectangle, 'y'>,
  ): number {
    const labelY: Record<AgentRoleProfile['id'], number> = {
      main: bounds.y + 4,
      apk: bounds.y - 50,
      system: bounds.y - 50,
      browser: bounds.y - 50,
      file: bounds.y - 50,
      search: bounds.y - 50,
    }

    return labelY[role.id]
  }

  function addAgentNameLabel(
    target: Container,
    role: AgentRoleProfile,
    textures: Record<string, Texture>,
  ): void {
    const bounds = target.getLocalBounds()
    const textureName = getAgentNameTextureName(role)
    const texture = textures[textureName]

    if (!texture) {
      throw new Error(`Missing agent name texture: ${textureName}`)
    }

    const label = new Sprite(texture)

    label.anchor.set(0.5, 1)
    label.scale.set(2.4)
    label.x = bounds.x + bounds.width / 2
    label.y = getAgentNameLabelY(role, bounds)
    label.eventMode = 'none'
    target.addChild(label)
  }

  function createMachineDock(): Container {
    const dock = new Container()
    const nodes = [
      { id: 'machine_a', label: 'Node A: Core' },
      { id: 'machine_b', label: 'Node B: Web' },
      { id: 'machine_c', label: 'Node C: Data' }
    ]
    
    const dockWidth = 600
    const dockHeight = 50
    const startX = (sceneWidth - dockWidth) / 2
    const startY = sceneHeight - 60

    // Subtle background for the dock area
    const bg = new Graphics()
    bg.roundRect(0, 0, dockWidth, dockHeight, 25)
      .fill({ color: 0xffffff, alpha: 0.6 })
      .stroke({ width: 1, color: 0xffffff, alpha: 0.8 })
    
    bg.x = startX
    bg.y = startY
    dock.addChild(bg)

    let activeNodeId = 'machine_a'
    const tabs: Container[] = []

    function renderTabs() {
      tabs.forEach(t => t.destroy())
      tabs.length = 0
      
      const tabWidth = (dockWidth - 20) / nodes.length
      
      nodes.forEach((node, index) => {
        const tab = new Container()
        const isActive = node.id === activeNodeId
        const tBg = new Graphics()
        
        tBg.roundRect(0, 0, tabWidth - 10, dockHeight - 12, 18)
           .fill({ color: isActive ? 0xffffff : 0x000000, alpha: isActive ? 1 : 0.05 })
           
        if (isActive) {
           tBg.stroke({ width: 1, color: 0x2f6fed, alpha: 0.4 })
        }

        const text = new Text({
          text: node.label,
          style: {
            fill: isActive ? '#2f6fed' : '#666666',
            fontFamily: 'Arial, Helvetica, sans-serif',
            fontSize: 14,
            fontWeight: isActive ? '700' : '500'
          },
        })
        text.anchor.set(0.5)
        text.x = (tabWidth - 10) / 2
        text.y = (dockHeight - 12) / 2

        tab.addChild(tBg, text)
        tab.x = startX + 10 + index * tabWidth
        tab.y = startY + 6
        
        tab.eventMode = 'static'
        tab.cursor = 'pointer'
        
        tab.on('pointerover', () => {
          if (!isActive) tBg.clear().roundRect(0, 0, tabWidth - 10, dockHeight - 12, 18).fill({ color: 0x000000, alpha: 0.1 })
        })
        tab.on('pointerout', () => {
          if (!isActive) tBg.clear().roundRect(0, 0, tabWidth - 10, dockHeight - 12, 18).fill({ color: 0x000000, alpha: 0.05 })
        })
        
        tab.on('pointertap', (e: FederatedPointerEvent) => {
          e.stopPropagation()
          if (node.id !== activeNodeId) {
            activeNodeId = node.id
            renderTabs()
            onSwitchMachine?.(node.id)
          }
        })
        
        tabs.push(tab)
        dock.addChild(tab)
      })
    }

    renderTabs()
    return dock
  }

  function layoutScene(scene: SceneController, width: number, height: number): void {
    if (width <= 0 || height <= 0) {
      return
    }

    layoutWidth = width
    layoutHeight = height

    const scale = Math.min(width / sceneWidth, height / sceneHeight) * viewportPadding

    scene.viewport.pivot.set(sceneWidth / 2, sceneHeight / 2)
    scene.viewport.scale.set(scale)
    scene.viewport.position.set(width / 2, height / 2)
    scene.container.hitArea = new Rectangle(0, 0, width, height)
  }

  async function createScene(): Promise<SceneController> {
    reportLoadProgress(0)

    const loadedTextures = await Assets.load<Texture>(
      [workstationImageUrl, teamImageUrl, agentTextImageUrl],
      (progress) => reportLoadProgress(progress * 0.28),
    )
    const baseTexture = loadedTextures[workstationImageUrl]
    const teamTexture = loadedTextures[teamImageUrl]
    const agentTextTexture = loadedTextures[agentTextImageUrl]
    const spritesheet = new Spritesheet(baseTexture, workstationSheet)
    const agentTextSpritesheet = new Spritesheet(agentTextTexture, agentTextSheet)
    await spritesheet.parse()
    reportLoadProgress(0.33)
    await agentTextSpritesheet.parse()
    reportLoadProgress(0.38)

    const textures = spritesheet.textures as Record<string, Texture>
    const agentTextTextures = agentTextSpritesheet.textures as Record<string, Texture>
    const root = new Container()
    const viewport = new Container()
    const content = new Container()
    const sceneryLayer = new Container()
    const kanbanLayer = new Container()
    const workstationLayer = new Container()
    const personLayer = new Container()
    const chairLayer = new Container()
    const effectLayer = new Container()
    const infoPanel = createAgentInfoPanel(teamTexture)
    const workstationFactory = useWorkstation({
      gui,
      spriteFactory,
      textureLoader,
      textures,
    })
    let completedWorkstations = 0
    const workstationProgressStart = 0.38
    const workstationProgressRange = 0.52
    async function createTrackedWorkstation<T extends keyof typeof agentRoleById>(
      role: AgentRoleProfile & { id: T },
    ) {
      const workstation = await workstationFactory.createWorkstation(role)

      completedWorkstations += 1
      reportLoadProgress(workstationProgressStart + (completedWorkstations / 6) * workstationProgressRange)

      return workstation
    }
    const [mainWorkstation, apkWorkstation, systemWorkstation, browserWorkstation, fileWorkstation, searchWorkstation] = await Promise.all([
      createTrackedWorkstation(agentRoleById.main as AgentRoleProfile & { id: 'main' }),
      createTrackedWorkstation(agentRoleById.apk as AgentRoleProfile & { id: 'apk' }),
      createTrackedWorkstation(agentRoleById.system as AgentRoleProfile & { id: 'system' }),
      createTrackedWorkstation(agentRoleById.browser as AgentRoleProfile & { id: 'browser' }),
      createTrackedWorkstation(agentRoleById.file as AgentRoleProfile & { id: 'file' }),
      createTrackedWorkstation(agentRoleById.search as AgentRoleProfile & { id: 'search' }),
    ])
    const workstations = {
      main: mainWorkstation,
      apk: apkWorkstation,
      system: systemWorkstation,
      browser: browserWorkstation,
      file: fileWorkstation,
      search: searchWorkstation,
    }
    const officeOrchestrator = useOfficeOrchestrator(workstations)

    sceneryLayer.addChild(spriteFactory.createSprite(textures, { name: 'water_bar.png', x: 0, y: 30, scale: 1 }))
    sceneryLayer.addChild(spriteFactory.createSprite(textures, { name: 'treadmill.png', x: 0, y: 290, scale: 1 }))
    sceneryLayer.addChild(spriteFactory.createSprite(textures, { name: 'toilet.png', x: 0, y: 584, scale: 1 }))
    
    // Create and position Kanban board
    const { createKanbanBoard } = useKanban()
    const kanbanBoard = createKanbanBoard()
    kanbanBoard.container.x = sceneWidth / 2 - 300 // Centered (board is 600px wide)
    kanbanBoard.container.y = 20
    kanbanLayer.addChild(kanbanBoard.container)

    // Sync with Multica Issues
    const { issues } = useMulticaSync()
    watch(issues, (newIssues) => {
      kanbanBoard.updateIssues(newIssues)
    }, { immediate: true, deep: true })

    content.addChild(sceneryLayer, kanbanLayer, workstationLayer, personLayer, chairLayer, effectLayer)

    Object.values(workstations).forEach((workstation) => {
      bindRoleInfo(workstation.desk, workstation.roleProfile, infoPanel)
      bindRoleInfo(workstation.person.container, workstation.roleProfile, infoPanel)
      addAgentNameLabel(workstation.person.container, workstation.roleProfile, agentTextTextures)
      workstationLayer.addChild(workstation.desk, workstation.screen.container)
      personLayer.addChild(workstation.person.container)
      chairLayer.addChild(workstation.chair)
      effectLayer.addChild(workstation.effect.container)
    })

    if (gui) {
      viewport.addChild(createCoordinateSystem())
    }

    viewport.addChild(content)
    
    // Add the node dock UI to the viewport
    const nodeDock = createMachineDock()
    viewport.addChild(nodeDock)
    
    root.addChild(viewport)
    root.addChild(infoPanel.container)
    root.eventMode = 'static'
    root.on('pointertap', () => {
      infoPanel.hide()
    })
    reportLoadProgress(1)

    return {
      container: root,
      viewport,
      workstations,
      officeOrchestrator,
    }
  }

  return {
    createScene,
    layoutScene,
  }
}
