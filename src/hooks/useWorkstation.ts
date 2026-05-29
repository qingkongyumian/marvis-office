import { AnimatedSprite, Container, Texture } from 'pixi.js'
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
import type { SpriteFactory } from './useSprite'
import type { ActionTextureLoader } from './useActionTextures'
import { type PersonController, usePerson } from './usePerson'

export type DeskVariant = 'boss' | 'app' | 'computer' | 'browser' | 'file' | 'search'

type WorkstationFactoryOptions = {
  gui?: GUI
  spriteFactory: SpriteFactory
  textureLoader: ActionTextureLoader
  textures: Record<string, Texture>
}

type ScreenPlaybackOptions = AgentActionPlaybackOptions
type EffectPlaybackOptions = AgentActionPlaybackOptions
type DeskLayers = {
  base: Container
  chair: Container
}

export type ScreenActionName = Extract<
  AgentActionName,
  | 'fc_screen_playing1'
  | 'fc_screen_playing2'
  | 'fc_screen_working_apk_use'
  | 'fc_screen_working_file_use'
  | 'fc_screen_working_main'
  | 'fc_screen_working_search_or_browser_use'
  | 'fc_screen_working_win_use'
>

export type WorkstationScreenController = {
  container: Container
  play: (actionName: ScreenActionName, options?: ScreenPlaybackOptions) => Promise<void>
  clear: () => void
}

export type EffectActionName = Extract<
  AgentActionName,
  'fc_ticket'
>

export type WorkstationEffectController = {
  container: Container
  play: (actionName: EffectActionName, options?: EffectPlaybackOptions) => Promise<void>
  clear: (actionName?: EffectActionName) => void
}

export type WorkstationController<T extends AgentId = AgentId> = {
  container: Container
  desk: Container
  chair: Container
  person: PersonController<T>
  screen: WorkstationScreenController
  effect: WorkstationEffectController
  roleProfile: AgentRoleProfile
}

const debugGroupBoundsColor = 0xffb570

const roleScreenActions = {
  main: 'fc_screen_working_main',
  browser: 'fc_screen_working_search_or_browser_use',
  file: 'fc_screen_working_file_use',
  search: 'fc_screen_working_search_or_browser_use',
  system: 'fc_screen_working_win_use',
  apk: 'fc_screen_working_apk_use',
} as const satisfies Record<AgentId, ScreenActionName>

export class WorkstationScreen implements WorkstationScreenController {
  readonly container: Container
  private sprite: AnimatedSprite | null = null
  private textureLoader: ActionTextureLoader
  private animationSpeed = 0.35

  constructor(textureLoader: ActionTextureLoader, x: number, y: number, scale: number) {
    this.textureLoader = textureLoader
    this.container = new Container()
    this.container.x = x
    this.container.y = y
    this.container.scale.set(scale)
  }

  async play(actionName: ScreenActionName, options: ScreenPlaybackOptions = {}): Promise<void> {
    const definition = getAgentActionDefinition(actionName)

    if (definition.layer !== 'screen') {
      throw new Error(`Action is not a screen action: ${actionName}`)
    }

    const textures = await this.textureLoader.loadActionTextures(actionName)
    const playback = {
      ...definition.playback,
      ...options,
    }
    const nextSprite = new AnimatedSprite(playback.reverse ? [...textures].reverse() : textures)

    nextSprite.x = playback.x ?? 0
    nextSprite.y = playback.y ?? 0
    nextSprite.alpha = playback.alpha ?? 1
    nextSprite.rotation = playback.rotation ?? 0
    nextSprite.angle = playback.angle ?? nextSprite.angle
    nextSprite.visible = playback.visible ?? true
    nextSprite.animationSpeed = playback.animationSpeed ?? this.animationSpeed
    nextSprite.loop = playback.loop ?? true
    if (typeof playback.scale === 'number') {
      nextSprite.scale.set(playback.scale)
    }
    else if (playback.scale) {
      nextSprite.scale.set(playback.scale.x, playback.scale.y)
    }
    nextSprite.play()

    this.container.addChild(nextSprite)

    if (this.sprite) {
      this.container.removeChild(this.sprite)
      this.sprite.destroy()
    }

    this.sprite = nextSprite
  }

  clear(): void {
    if (!this.sprite) {
      return
    }

    this.container.removeChild(this.sprite)
    this.sprite.destroy()
    this.sprite = null
  }
}

export class WorkstationEffect implements WorkstationEffectController {
  readonly container: Container
  private sprite: AnimatedSprite | null = null
  private currentAction: EffectActionName | null = null
  private textureLoader: ActionTextureLoader
  private animationSpeed = 0.35

  constructor(textureLoader: ActionTextureLoader, x: number, y: number, scale: number) {
    this.textureLoader = textureLoader
    this.container = new Container()
    this.container.x = x
    this.container.y = y
    this.container.scale.set(scale)
  }

  async play(actionName: EffectActionName, options: EffectPlaybackOptions = {}): Promise<void> {
    const definition = getAgentActionDefinition(actionName)

    if (definition.layer !== 'effect') {
      throw new Error(`Action is not a workstation effect: ${actionName}`)
    }

    const textures = await this.textureLoader.loadActionTextures(actionName)
    const playback = {
      ...definition.playback,
      ...options,
    }
    const nextSprite = new AnimatedSprite(playback.reverse ? [...textures].reverse() : textures)

    nextSprite.x = playback.x ?? 0
    nextSprite.y = playback.y ?? 0
    nextSprite.alpha = playback.alpha ?? 1
    nextSprite.rotation = playback.rotation ?? 0
    nextSprite.angle = playback.angle ?? nextSprite.angle
    nextSprite.visible = playback.visible ?? true
    nextSprite.animationSpeed = playback.animationSpeed ?? this.animationSpeed
    nextSprite.loop = playback.loop ?? true
    if (typeof playback.scale === 'number') {
      nextSprite.scale.set(playback.scale)
    }
    else if (playback.scale) {
      nextSprite.scale.set(playback.scale.x, playback.scale.y)
    }
    nextSprite.play()

    this.container.addChild(nextSprite)

    if (this.sprite) {
      this.container.removeChild(this.sprite)
      this.sprite.destroy()
    }

    this.sprite = nextSprite
    this.currentAction = actionName
  }

  clear(actionName?: EffectActionName): void {
    if (!this.sprite) {
      return
    }

    if (actionName && actionName !== this.currentAction) {
      return
    }

    this.container.removeChild(this.sprite)
    this.sprite.destroy()
    this.sprite = null
    this.currentAction = null
  }
}

export class BaseWorkstation<T extends AgentId> implements WorkstationController<T> {
  readonly container: Container
  readonly desk: Container
  readonly chair: Container
  readonly person: PersonController<T>
  readonly screen: WorkstationScreenController
  readonly effect: WorkstationEffectController
  readonly roleProfile: AgentRoleProfile

  constructor(
    roleProfile: AgentRoleProfile,
    desk: Container,
    chair: Container,
    person: PersonController<T>,
    screen: WorkstationScreenController,
    effect: WorkstationEffectController,
  ) {
    this.roleProfile = roleProfile
    this.desk = desk
    this.chair = chair
    this.person = person
    this.screen = screen
    this.effect = effect
    this.container = new Container()
    this.container.addChild(this.desk, this.screen.container, this.person.container, this.chair, this.effect.container)
  }
}

export function useWorkstation({
  gui,
  spriteFactory,
  textureLoader,
  textures,
}: WorkstationFactoryOptions) {
  const personFactory = usePerson({ gui, textureLoader })

  function createDeskGroup(role: AgentRoleProfile): DeskLayers {
    const group = new Container()
    const chair = new Container()
    const isBoss = role.deskVariant === 'boss'
    const scale = 1

    group.x = role.deskPosition.x
    group.y = role.deskPosition.y
    chair.x = role.deskPosition.x
    chair.y = role.deskPosition.y

    group.addChild(
      spriteFactory.createSprite(textures, {
        name: isBoss ? 'shadow_boss.png' : 'shadow.png',
        x: -216,
        y: isBoss ? 256 : 181,
        scale,
        alpha: isBoss ? 0.8 : 0.72,
      }),
    )
    group.addChild(
      spriteFactory.createSprite(textures, {
        name: isBoss ? 'desk_boss.png' : 'desk.png',
        x: 0,
        y: 0,
        scale,
      }),
    )
    chair.addChild(
      spriteFactory.createSprite(textures, {
        name: isBoss ? 'chair_boss.png' : 'chair.png',
        x: isBoss ? 187 : 197,
        y: isBoss ? 257 : 187,
        scale,
      }),
    )
    if (isBoss) {
      group.addChild(
        spriteFactory.createSprite(textures, {
          name: 'screen.png',
          x: 184,
          y: -18,
          scale,
        }),
      )
    }
    group.addChild(
      spriteFactory.createSprite(textures, {
        name: isBoss ? 'screen_on.png' : 'screen.png',
        x: isBoss ? 190.8 : 184,
        y: isBoss ? -10.4 : -95,
        scale,
      }),
    )

    group.scale.set(0.3)
    chair.scale.set(0.3)
    spriteFactory.addBoundsGuide(group, debugGroupBoundsColor)

    return { base: group, chair }
  }

  async function createWorkstation<T extends AgentId>(
    roleProfile: AgentRoleProfile & { id: T },
  ): Promise<WorkstationController<T>> {
    const desk = createDeskGroup(roleProfile)
    const person = await personFactory.createPerson(
      roleProfile,
      roleProfile.id === 'main' ? {} : { x: roleProfile.position.x - 4, y: roleProfile.position.y - 20 },
    )
    const screen = new WorkstationScreen(
      textureLoader,
      roleProfile.position.x,
      roleProfile.position.y,
      0.45,
    )
    const effect = new WorkstationEffect(
      textureLoader,
      roleProfile.position.x,
      roleProfile.position.y,
      0.45,
    )

    return new BaseWorkstation(roleProfile, desk.base, desk.chair, person, screen, effect)
  }

  function getDefaultScreenAction(role: AgentId): ScreenActionName {
    return roleScreenActions[role]
  }

  function getRoleWorkAction(role: AgentId): AgentActionDefinition {
    return getAgentActionDefinition(roleSpriteActions[role].work)
  }

  return {
    createWorkstation,
    getDefaultScreenAction,
    getRoleWorkAction,
  }
}
