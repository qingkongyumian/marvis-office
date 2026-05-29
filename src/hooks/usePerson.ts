import { AnimatedSprite, Container, Graphics, Text } from 'pixi.js'
import { Easing, Tween } from '@tweenjs/tween.js'
import type GUI from 'lil-gui'
import {
  type AgentActionDefinition,
  type AgentActionName,
  type AgentActionPlaybackOptions,
  type AgentId,
  getAgentActionDefinition,
  roleSpriteActions,
} from '../assets/agent'
import type { AgentRoleProfile } from '../assets/agent/roles'
import type { ActionTextureLoader } from './useActionTextures'

type PersonFactoryOptions = {
  gui?: GUI
  textureLoader: ActionTextureLoader
}

export type RolePersonActionName<T extends AgentId> = (typeof roleSpriteActions)[T]['actions'][number]

export type VisualAnchorName = 'center' | 'bottomCenter'
type VisualAnchorOffset = { x: number; y: number }

export type PersonLayerOptions = AgentActionPlaybackOptions & {
  preserveVisualAnchor?: VisualAnchorName
  visualAnchorOffset?: VisualAnchorOffset
}

type PersonInitialState<T extends AgentId> = {
  x: number
  y: number
  scale: number
  animationSpeed: number
  action: RolePersonActionName<T>
}

export type CreatePersonOptions<T extends AgentId> = Partial<PersonInitialState<T>>

export type MoveToOptions<T extends AgentId> = {
  duration?: number
  easing?: (amount: number) => number
  action?: RolePersonActionName<T> | false
  afterAction?: RolePersonActionName<T> | false
}

type MoveVisualAnchorToOptions<T extends AgentId> = MoveToOptions<T> & {
  anchor?: VisualAnchorName
}

export class PersonRoleAction<T extends AgentId> {
  private definition: AgentActionDefinition
  private playAction: (
    actionName: RolePersonActionName<T>,
    options?: PersonLayerOptions,
  ) => Promise<void>
  private hideLayer: (layerName: AgentActionDefinition['layer']) => void

  constructor(
    definition: AgentActionDefinition,
    playAction: (
      actionName: RolePersonActionName<T>,
      options?: PersonLayerOptions,
    ) => Promise<void>,
    hideLayer: (layerName: AgentActionDefinition['layer']) => void,
  ) {
    this.definition = definition
    this.playAction = playAction
    this.hideLayer = hideLayer
  }

  get name(): RolePersonActionName<T> {
    return this.definition.name as RolePersonActionName<T>
  }

  get group(): AgentActionDefinition['group'] {
    return this.definition.group
  }

  get layer(): AgentActionDefinition['layer'] {
    return this.definition.layer
  }

  async play(options: PersonLayerOptions = {}): Promise<void> {
    await this.playAction(this.name, {
      ...this.definition.playback,
      ...options,
    })
  }

  hide(): void {
    this.hideLayer(this.definition.layer)
  }
}

export type PersonController<T extends AgentId = AgentId> = {
  container: Container
  role: T
  roleProfile: AgentRoleProfile
  roleActions: (typeof roleSpriteActions)[T]
  availableActions: readonly RolePersonActionName<T>[]
  action: (actionName: RolePersonActionName<T>) => PersonRoleAction<T>
  play: (actionName: RolePersonActionName<T>, options?: PersonLayerOptions) => Promise<void>
  playBody: (actionName: RolePersonActionName<T>, options?: PersonLayerOptions) => Promise<void>
  getVisualAnchorPosition: (anchor?: VisualAnchorName) => { x: number; y: number }
  moveTo: (x: number, y: number, options?: MoveToOptions<T>) => Promise<void>
  moveVisualAnchorTo: (x: number, y: number, options?: MoveVisualAnchorToOptions<T>) => Promise<void>
  setAnimationSpeed: (value: number) => void
}

const defaultPersonInitialState = {
  x: 491,
  y: 57,
  scale: 0.45,
  animationSpeed: 0.35,
}

function runTween<T extends object>(tween: Tween<T>): Promise<void> {
  return new Promise((resolve) => {
    let frameId = 0
    let isComplete = false

    function finish(): void {
      if (isComplete) {
        return
      }

      isComplete = true
      window.cancelAnimationFrame(frameId)
      resolve()
    }

    function tick(time: number): void {
      const isPlaying = tween.update(time)

      if (isPlaying && !isComplete) {
        frameId = window.requestAnimationFrame(tick)
        return
      }

      finish()
    }

    tween.onComplete(finish)
    tween.start(performance.now())
    frameId = window.requestAnimationFrame(tick)
  })
}

function getSpriteLocalBounds(sprite: AnimatedSprite) {
  const bounds = sprite.getLocalBounds()
  const left = sprite.x + Math.min(bounds.x * sprite.scale.x, (bounds.x + bounds.width) * sprite.scale.x)
  const right = sprite.x + Math.max(bounds.x * sprite.scale.x, (bounds.x + bounds.width) * sprite.scale.x)
  const top = sprite.y + Math.min(bounds.y * sprite.scale.y, (bounds.y + bounds.height) * sprite.scale.y)
  const bottom = sprite.y + Math.max(bounds.y * sprite.scale.y, (bounds.y + bounds.height) * sprite.scale.y)

  return {
    left,
    right,
    top,
    bottom,
    centerX: (left + right) / 2,
    centerY: (top + bottom) / 2,
  }
}

function getSpriteVisualAnchor(
  sprite: AnimatedSprite,
  anchor: VisualAnchorName,
  offset: VisualAnchorOffset = { x: 0, y: 0 },
): { x: number; y: number } {
  const bounds = getSpriteLocalBounds(sprite)

  if (anchor === 'bottomCenter') {
    return { x: bounds.centerX + offset.x, y: bounds.bottom + offset.y }
  }

  return { x: bounds.centerX + offset.x, y: bounds.centerY + offset.y }
}

export function usePerson({ gui, textureLoader }: PersonFactoryOptions) {
  async function createPerson<T extends AgentId>(
    roleProfile: AgentRoleProfile & { id: T },
    options: CreatePersonOptions<T> = {},
  ): Promise<PersonController<T>> {
    const roleActions = roleSpriteActions[roleProfile.id]
    const initialState: PersonInitialState<T> = {
      ...defaultPersonInitialState,
      action: roleActions.default as RolePersonActionName<T>,
      ...roleProfile.position,
      ...options,
    }
    const container = new Container()
    const spriteLayerContainer = new Container()
    const debugGuide = new Container()
    const debugGraphics = new Graphics()
    const debugLabel = new Text({
      text: '',
      style: {
        fill: 0xffffff,
        fontFamily: 'monospace',
        fontSize: 18,
        stroke: { color: 0x101820, width: 4 },
      },
    })
    const spritesByLayer = new Map<AgentActionDefinition['layer'], AnimatedSprite>()
    const visualAnchorOffsetsByLayer = new Map<AgentActionDefinition['layer'], VisualAnchorOffset>()
    let currentAnimationSpeed = initialState.animationSpeed
    let currentAction = initialState.action

    container.x = initialState.x
    container.y = initialState.y
    container.scale.set(initialState.scale)
    debugGuide.visible = Boolean(gui)
    debugLabel.x = 12
    debugLabel.y = -54
    debugGuide.addChild(debugGraphics, debugLabel)
    container.addChild(spriteLayerContainer, debugGuide)

    function getCurrentSprite(): AnimatedSprite | null {
      return spritesByLayer.get('body') ?? null
    }

    function updateDebugGuide(): void {
      if (!debugGuide.visible) {
        return
      }

      const sprite = getCurrentSprite()

      debugGraphics.clear()
      debugGraphics
        .moveTo(-36, 0)
        .lineTo(36, 0)
        .moveTo(0, -36)
        .lineTo(0, 36)
        .stroke({ width: 3, color: 0xff3b30, alpha: 0.95 })
        .circle(0, 0, 7)
        .fill({ color: 0xff3b30, alpha: 0.95 })

      if (!sprite) {
        debugLabel.text = `red origin(moveTo): ${container.x.toFixed(1)}, ${container.y.toFixed(1)}`
        return
      }

      const bounds = getSpriteLocalBounds(sprite)
      const visualAnchorOffset = visualAnchorOffsetsByLayer.get('body')
      const visualAnchor = getSpriteVisualAnchor(sprite, 'bottomCenter', visualAnchorOffset)

      debugGraphics
        .rect(bounds.left, bounds.top, bounds.right - bounds.left, bounds.bottom - bounds.top)
        .stroke({ width: 3, color: 0x34c759, alpha: 0.85 })
        .moveTo(bounds.centerX, bounds.top - 20)
        .lineTo(bounds.centerX, bounds.bottom + 20)
        .stroke({ width: 3, color: 0x0a84ff, alpha: 0.95 })
        .moveTo(bounds.centerX - 20, bounds.centerY)
        .lineTo(bounds.centerX + 20, bounds.centerY)
        .stroke({ width: 2, color: 0x0a84ff, alpha: 0.95 })
        .circle(visualAnchor.x, visualAnchor.y, 6)
        .fill({ color: 0xaf52de, alpha: 0.95 })
        .circle(sprite.x, sprite.y, 5)
        .fill({ color: 0xffcc00, alpha: 0.95 })

      debugLabel.text = [
        `red origin(moveTo): ${container.x.toFixed(1)}, ${container.y.toFixed(1)}`,
        `yellow sprite origin: ${sprite.x.toFixed(1)}, ${sprite.y.toFixed(1)}`,
        `blue flip center: ${bounds.centerX.toFixed(1)}, ${bounds.centerY.toFixed(1)}`,
        `purple visual anchor: ${visualAnchor.x.toFixed(1)}, ${visualAnchor.y.toFixed(1)}`,
        `sprite scale: ${sprite.scale.x.toFixed(2)}, ${sprite.scale.y.toFixed(2)}`,
      ].join('\n')
    }

    function startDebugGuideUpdates(): void {
      function tick(): void {
        updateDebugGuide()
        window.requestAnimationFrame(tick)
      }

      window.requestAnimationFrame(tick)
    }

    function setAnimationSpeed(value: number): void {
      currentAnimationSpeed = value
      spritesByLayer.forEach((sprite) => {
        sprite.animationSpeed = value
      })
    }

    function hideLayer(layerName: AgentActionDefinition['layer']): void {
      const sprite = spritesByLayer.get(layerName)

      if (!sprite) {
        return
      }

      spriteLayerContainer.removeChild(sprite)
      sprite.destroy()
      spritesByLayer.delete(layerName)
    }

    async function playLayer(
      layerName: AgentActionDefinition['layer'],
      actionName: AgentActionName,
      options: PersonLayerOptions = {},
    ): Promise<void> {
      const previousSprite = spritesByLayer.get(layerName)
      const previousVisualAnchorOffset = visualAnchorOffsetsByLayer.get(layerName)
      const preservedAnchor = options.preserveVisualAnchor && previousSprite
        ? getSpriteVisualAnchor(previousSprite, options.preserveVisualAnchor, previousVisualAnchorOffset)
        : undefined
      const nextVisualAnchorOffset = options.visualAnchorOffset ?? { x: 0, y: 0 }
      const textures = await textureLoader.loadActionTextures(actionName, {
        replaceDefaultRedWith: layerName === 'body' ? roleProfile.scarfColor : undefined,
      })
      const nextSprite = new AnimatedSprite(options.reverse ? [...textures].reverse() : textures)

      nextSprite.x = options.x ?? 0
      nextSprite.y = options.y ?? 0
      nextSprite.alpha = options.alpha ?? 1
      nextSprite.rotation = options.rotation ?? 0
      nextSprite.angle = options.angle ?? nextSprite.angle
      nextSprite.visible = options.visible ?? true
      nextSprite.animationSpeed = options.animationSpeed ?? currentAnimationSpeed
      nextSprite.loop = options.loop ?? true
      if (typeof options.scale === 'number') {
        nextSprite.scale.set(options.scale)
      }
      else if (options.scale) {
        nextSprite.scale.set(options.scale.x, options.scale.y)
        if (options.scale.x < 0) {
          nextSprite.x += nextSprite.width
        }
        if (options.scale.y < 0) {
          nextSprite.y += nextSprite.height
        }
      }
      nextSprite.play()
      spritesByLayer.set(layerName, nextSprite)
      visualAnchorOffsetsByLayer.set(layerName, nextVisualAnchorOffset)
      spriteLayerContainer.addChild(nextSprite)

      if (previousSprite) {
        spriteLayerContainer.removeChild(previousSprite)
        previousSprite.destroy()
      }
      if (preservedAnchor) {
        const nextAnchor = getSpriteVisualAnchor(nextSprite, options.preserveVisualAnchor as VisualAnchorName, nextVisualAnchorOffset)

        container.x += (preservedAnchor.x - nextAnchor.x) * container.scale.x
        container.y += (preservedAnchor.y - nextAnchor.y) * container.scale.y
      }
      updateDebugGuide()
    }

    async function playBody(
      actionName: RolePersonActionName<T>,
      options: PersonLayerOptions = {},
    ): Promise<void> {
      const definition = getAgentActionDefinition(actionName as AgentActionName)

      if (definition.layer === 'screen') {
        throw new Error(`Screen action must be played from workstation screen: ${actionName}`)
      }

      currentAction = actionName
      await playLayer('body', actionName as AgentActionName, {
        ...definition.playback,
        ...options,
      })

      hideLayer('scarf')
    }

    async function play(
      actionName: RolePersonActionName<T>,
      options: PersonLayerOptions = {},
    ): Promise<void> {
      await playBody(actionName, options)
    }

    function action(actionName: RolePersonActionName<T>): PersonRoleAction<T> {
      return new PersonRoleAction(
        getAgentActionDefinition(actionName as AgentActionName),
        play,
        hideLayer,
      )
    }

    async function moveTo(
      x: number,
      y: number,
      options: MoveToOptions<T> = {},
    ): Promise<void> {
      const movementAction = options.action === false
        ? undefined
        : options.action ?? roleActions.walk as RolePersonActionName<T>
      const afterAction = options.afterAction === false
        ? undefined
        : options.afterAction ?? currentAction
      const tween = new Tween(container)
        .to({ x, y }, options.duration ?? 900)
        .easing(options.easing ?? Easing.Quadratic.InOut)

      if (movementAction) {
        await Promise.all([
          play(movementAction),
          runTween(tween),
        ])
      }
      else {
        await runTween(tween)
      }

      if (afterAction) {
        await play(afterAction)
      }
    }

    function getVisualAnchorPosition(anchor: VisualAnchorName = 'bottomCenter'): { x: number; y: number } {
      const sprite = getCurrentSprite()

      if (!sprite) {
        return { x: container.x, y: container.y }
      }

      const visualAnchor = getSpriteVisualAnchor(
        sprite,
        anchor,
        visualAnchorOffsetsByLayer.get('body'),
      )

      return {
        x: container.x + visualAnchor.x * container.scale.x,
        y: container.y + visualAnchor.y * container.scale.y,
      }
    }

    async function moveVisualAnchorTo(
      x: number,
      y: number,
      options: MoveVisualAnchorToOptions<T> = {},
    ): Promise<void> {
      const sprite = getCurrentSprite()

      if (!sprite) {
        await moveTo(x, y, options)
        return
      }

      const anchor = getSpriteVisualAnchor(
        sprite,
        options.anchor ?? 'bottomCenter',
        visualAnchorOffsetsByLayer.get('body'),
      )

      await moveTo(
        x - anchor.x * container.scale.x,
        y - anchor.y * container.scale.y,
        options,
      )
    }

    await play(currentAction)
    addPersonGui(
      roleProfile.id,
      container,
      initialState,
      getCurrentSprite,
      setAnimationSpeed,
      play,
      debugGuide,
      updateDebugGuide,
    )
    if (gui) {
      startDebugGuideUpdates()
    }

    return {
      container,
      role: roleProfile.id,
      roleProfile,
      roleActions,
      availableActions: roleActions.actions as readonly RolePersonActionName<T>[],
      action,
      play,
      playBody,
      getVisualAnchorPosition,
      moveTo,
      moveVisualAnchorTo,
      setAnimationSpeed,
    }
  }

  function addPersonGui<T extends AgentId>(
    role: T,
    container: Container,
    initialState: PersonInitialState<T>,
    getCurrentSprite: () => AnimatedSprite | null,
    setCurrentAnimationSpeed: (value: number) => void,
    playAction: (actionName: RolePersonActionName<T>) => Promise<void>,
    debugGuide: Container,
    updateDebugGuide: () => void,
  ): void {
    if (!gui) {
      return
    }

    const folder = gui.addFolder(`Person ${role}`)
    folder.close()
    const roleActions = roleSpriteActions[role]
    const personActions = roleActions.actions.filter((actionName) => {
      return getAgentActionDefinition(actionName).layer !== 'screen'
    }) as RolePersonActionName<T>[]
    const proxy = {
      ...initialState,
      showCoordinateGuide: debugGuide.visible,
    }

    folder.add(container, 'x', -1000, 1600, 0.1).listen()
    folder.add(container, 'y', -1000, 1200, 0.1).listen()
    folder.add(proxy, 'scale', 0.01, 1, 0.01).onChange((value: number) => { container.scale.set(value) })
    folder.add(proxy, 'animationSpeed', 0.01, 1, 0.01).onChange((value: number) => {
      setCurrentAnimationSpeed(value)
      const sprite = getCurrentSprite()
      if (sprite) {
        sprite.animationSpeed = value
      }
    })
    folder.add(proxy, 'action', personActions).onChange((value: RolePersonActionName<T>) => {
      void playAction(value)
    })
    folder.add(proxy, 'showCoordinateGuide').onChange((value: boolean) => {
      debugGuide.visible = value
      updateDebugGuide()
    })
  }

  return {
    createPerson,
  }
}
