
import type { AgentId } from '../assets/agent'
import type { OfficeOrchestrator } from './useOfficeOrchestrator'
import type { RolePersonActionName } from './usePerson'

type MovementPoint<T extends AgentId> = {
  x: number
  y: number
  action: RolePersonActionName<T>
  minDuration?: number
  speed?: number
}

export function useAnimation(officeOrchestrator: OfficeOrchestrator) {
  const { workstation, sequence, parallel, wait } = officeOrchestrator
  const defaultWalkSpeed = 0.22
  const defaultMinMoveDuration = 800
  const repeatDelay = 10000
  const repeatTimeouts = new Set<number>()
  let isStopped = false

  function runRepeatingAnimation(animation: () => Promise<void>): void {
    async function run(): Promise<void> {
      if (isStopped) {
        return
      }

      try {
        await animation()
      }
      catch (error) {
        console.error('Animation loop failed', error)
      }
      finally {
        if (isStopped) {
          return
        }

        const timeoutId = window.setTimeout(() => {
          repeatTimeouts.delete(timeoutId)
          void run()
        }, repeatDelay)

        repeatTimeouts.add(timeoutId)
      }
    }

    void run()
  }

  async function movePersonTo<T extends AgentId>(
    role: T,
    point: MovementPoint<T>,
  ): Promise<void> {
    const person = workstation[role].person
    const container = person.person.container
    const from = { x: container.x, y: container.y }
    const distance = Math.hypot(point.x - from.x, point.y - from.y)
    const duration = Math.max(
      point.minDuration ?? defaultMinMoveDuration,
      Math.round(distance / (point.speed ?? defaultWalkSpeed)),
    )

    await person.play(point.action)
    await new Promise<void>((resolve) => {
      const startTime = performance.now()

      function tick(now: number): void {
        const progress = Math.min((now - startTime) / duration, 1)
        const eased = progress < 0.5
          ? 2 * progress * progress
          : 1 - ((-2 * progress + 2) ** 2) / 2

        container.x = from.x + (point.x - from.x) * eased
        container.y = from.y + (point.y - from.y) * eased

        if (progress < 1) {
          if (!isStopped) window.requestAnimationFrame(tick)
          else resolve()
          return
        }

        resolve()
      }

      if (!isStopped) window.requestAnimationFrame(tick)
      else resolve()
    })
  }

  async function marvisAnimation(): Promise<void> {
    let mainChairLeavingCenter = { x: 0, y: 0 }
    await sequence(
      async () => {
        workstation.main.screen.clear()
        await workstation.main.person.play('standby')
      },
      () => wait(1000),
      () => workstation.main.effect.play('fc_ticket', { loop: false }),
      () => wait(1000),
      // 开始派发任务
      () => parallel(
        () => workstation.main.person.play('working'),
        () => workstation.main.screen.play('fc_screen_working_main'),
      ),
      () => wait(3000),
      () => workstation.main.screen.clear(),
      // 将任务派发给 Browser Agent
      () => workstation.main.person.play('off_chair', {
        loop: false,
        // x: 540,
        scale: { x: -1, y: 1 },
        visualAnchorOffset: { x: 115, y: 0 },
      }),
      () => wait(2000),
      // 开始走动以及移动
      () => workstation.main.person.play('fc_leaving', {
        scale: { x: -1, y: 1 },
        preserveVisualAnchor: 'bottomCenter',
      }),
      async () => {
        mainChairLeavingCenter = workstation.main.person.getVisualAnchorPosition('center')
      },
      () => workstation.main.person.moveTo(632.8, 57, {
        action: false,
        afterAction: false,
        duration: 1200,
      }),
      () => workstation.main.person.moveTo(632.8, 627, {
        action: false,
        afterAction: false,
        duration: 5000,
      }),
      () => workstation.main.person.moveTo(732, 627, {
        action: false,
        afterAction: false,
        duration: 1200,
      }),
      // 开始说话
      () => parallel(
        () => workstation.main.person.play('talking_on_stand-0', {
          loop: false,
          scale: { x: -1, y: 1 },
          preserveVisualAnchor: 'bottomCenter',
        }),
        () => workstation.search.person.play('talking_on_seat', { loop: false }),
      ),
      () => wait(4000),
      () => workstation.search.person.play('salute', { loop: false }),
      () => wait(4000),
      // 讲话结束返回工位
      () => parallel(
        () => workstation.main.person.play('fc_leaving', { reverse: false }),
        () => workstation.search.person.play('working')
      ),
      () => workstation.main.person.moveTo(632.8, 627, {
        action: false,
        afterAction: false,
        duration: 1200,
      }),
      () => workstation.main.person.moveTo(632.8, 57, {
        action: false,
        afterAction: false,
        duration: 5000,
      }),
      () => workstation.main.person.play('fc_leaving', {
        scale: { x: 1, y: 1 },
        preserveVisualAnchor: 'bottomCenter',
      }),
      () => workstation.main.person.moveVisualAnchorTo(
        mainChairLeavingCenter.x,
        mainChairLeavingCenter.y,
        {
          anchor: 'center',
          action: false,
          afterAction: false,
          duration: 1200,
        },
      ),
      () => workstation.main.person.play('off_chair', {
        loop: false,
        reverse: true,
        scale: { x: -1, y: 1 },
        preserveVisualAnchor: 'bottomCenter',
        visualAnchorOffset: { x: 115, y: 0 },
      }),
      () => wait(2000),
      () => workstation.main.person.play('working'),
      () => workstation.main.screen.play('fc_screen_working_main'),
    )
  }

  async function computerAgentAnimation(): Promise<void> {
    let mainChairLeavingCenter = { x: 0, y: 0 }
    await sequence(
      async () => {
        await workstation.system.person.play('peek')
      },
      () => wait(2000),
      () => workstation.system.person.play('off_chair', {
        loop: false,
        // x: 540,
        scale: { x: 1, y: 1 },
        visualAnchorOffset: { x: -115, y: 0 },
      }),
      () => wait(2000),
      // 开始走动以及移动
      () => workstation.system.person.play('fc_leaving', {
        scale: { x: 1, y: 1 },
        preserveVisualAnchor: 'center',
      }),
      async () => {
        mainChairLeavingCenter = workstation.system.person.getVisualAnchorPosition('center')
      },
      () => workstation.system.person.moveTo(220, 305, {
        action: false,
        afterAction: false,
        duration: 3000,
      }),
      // 跑步
      () => workstation.system.person.play('running_treadmill', {
        loop: false,
        preserveVisualAnchor: 'center',
      }),
      () => wait(2100),
      () => workstation.system.person.play('running_treadmill', {
        loop: false,
        reverse: true,
        preserveVisualAnchor: 'center',
      }),
      () => wait(2000),
      () => workstation.system.person.play('fc_leaving', {
        scale: { x: -1, y: 1 },
        preserveVisualAnchor: 'center',
      }),
      () => workstation.system.person.moveVisualAnchorTo(
        mainChairLeavingCenter.x,
        mainChairLeavingCenter.y,
        {
          anchor: 'center',
          action: false,
          afterAction: false,
          duration: 3000,
        },
      ),
      () => workstation.system.person.play('off_chair', {
        loop: false,
        reverse: true,
        scale: { x: 1, y: 1 },
        preserveVisualAnchor: 'center',
        visualAnchorOffset: { x: -115, y: 0 },
      }),
      () => wait(2000),
      () => workstation.system.person.play('sleeping')
    )
  }

  async function init(): Promise<void> {
    isStopped = false
    await parallel(
      // 默认等待
      () => workstation.main.person.play('standby'),
      // 默认工作
      () => parallel(
        () => workstation.apk.screen.play('fc_screen_working_apk_use'),
        () => workstation.apk.person.play('working'),
      ),
      // 默认睡觉
      () => parallel(
        // () => workstation.system.screen.play('fc_screen_working_win_use'),
        () => workstation.system.person.play('sleeping'),
      ),
      // 默认打游戏
      () => parallel(
        () => workstation.browser.screen.play('fc_screen_playing1'),
        () => workstation.browser.person.play('working'),
      ),
      // 默认健身
      () => parallel(
        () => workstation.file.screen.play('fc_screen_playing2'),
        () => workstation.file.person.play("working"),
      ),
      // 默认拉屎
      () => parallel(
        () => workstation.search.screen.play('fc_screen_working_search_or_browser_use'),
        () => workstation.search.person.play('working'),
      ),
    )

    void sequence(
      () => wait(2000),
      async () => {
        runRepeatingAnimation(marvisAnimation)
        runRepeatingAnimation(computerAgentAnimation)
      },
    )
  }

  function stop(): void {
    isStopped = true
    repeatTimeouts.forEach((timeoutId) => window.clearTimeout(timeoutId))
    repeatTimeouts.clear()
  }

  return {
    workstation,
    sequence,
    parallel,
    wait,
    init,
    movePersonTo,
    stop,
  }
}
