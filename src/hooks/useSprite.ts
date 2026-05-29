import { Container, Graphics, Sprite, Texture } from 'pixi.js'
import type GUI from 'lil-gui'

export type WorkstationTextureName =
  | 'water_bar.png'
  | 'treadmill.png'
  | 'toilet.png'
  | 'shadow_boss.png'
  | 'shadow.png'
  | 'screen_on.png'
  | 'screen_img.png'
  | 'screen.png'
  | 'desk_boss.png'
  | 'desk.png'
  | 'chair_boss.png'
  | 'chair.png'

export type SpriteOptions = {
  name: WorkstationTextureName
  x: number
  y: number
  scale?: number
  anchor?: number
  alpha?: number
  rotation?: number
}

type SpriteFactoryOptions = {
  debugBoundsColor: number
  gui?: GUI
}

export type SpriteFactory = {
  addBoundsGuide: (target: Container, color: number) => void
  createSprite: (textures: Record<string, Texture>, options: SpriteOptions) => Sprite
  resetSpriteCount: () => void
}

export function useSprite({ debugBoundsColor, gui }: SpriteFactoryOptions): SpriteFactory {
  let spriteCount = 0

  function addBoundsGuide(target: Container, color: number): void {
    if (!gui) {
      return
    }

    const bounds = target.getLocalBounds()

    if (bounds.width <= 0 || bounds.height <= 0) {
      return
    }

    const guide = new Graphics()
    guide
      .rect(bounds.x, bounds.y, bounds.width, bounds.height)
      .stroke({ width: 2, color, alpha: 0.5 })

    target.addChild(guide)
  }

  function createSprite(textures: Record<string, Texture>, options: SpriteOptions): Sprite {
    const sprite = new Sprite(textures[options.name])
    sprite.x = options.x
    sprite.y = options.y
    sprite.anchor.set(options.anchor ?? 0)
    sprite.scale.set(options.scale ?? 1)
    sprite.alpha = options.alpha ?? 1
    sprite.rotation = options.rotation ?? 0
    addBoundsGuide(sprite, debugBoundsColor)

    if (!gui) {
      return sprite
    }

    spriteCount += 1

    return sprite
  }

  function resetSpriteCount(): void {
    spriteCount = 0
  }

  return {
    addBoundsGuide,
    createSprite,
    resetSpriteCount,
  }
}
