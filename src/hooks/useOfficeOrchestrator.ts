import type { AgentId } from '../assets/agent'
import type { PersonController, RolePersonActionName } from './usePerson'
import type { EffectActionName, WorkstationController } from './useWorkstation'

type WorkstationMap = {
  [Role in AgentId]: WorkstationController<Role>
}

type OrchestratorStep = () => Promise<void>

type PersonActions<T extends AgentId> = {
  person: PersonController<T>
  play: PersonController<T>['play']
  default: () => Promise<void>
  walk: () => Promise<void>
  getVisualAnchorPosition: PersonController<T>['getVisualAnchorPosition']
  moveTo: PersonController<T>['moveTo']
  moveVisualAnchorTo: PersonController<T>['moveVisualAnchorTo']
}

type ScreenActions<T extends AgentId> = {
  play: WorkstationController<T>['screen']['play']
  clear: () => Promise<void>
}

type EffectActions = {
  play: WorkstationController['effect']['play']
  clear: (actionName?: EffectActionName) => Promise<void>
}

type WorkstationActions<T extends AgentId> = {
  workstation: WorkstationController<T>
  person: PersonActions<T>
  screen: ScreenActions<T>
  effect: EffectActions
}

export type OfficeOrchestrator = {
  workstations: WorkstationMap
  workstation: {
    [Role in AgentId]: WorkstationActions<Role>
  }
  wait: (ms: number) => Promise<void>
  sequence: (...steps: OrchestratorStep[]) => Promise<void>
  parallel: (...steps: OrchestratorStep[]) => Promise<void>
}

function createWorkstationActions<T extends AgentId>(
  workstation: WorkstationController<T>,
): WorkstationActions<T> {
  return {
    workstation,
    person: {
      person: workstation.person,
      play: workstation.person.play,
      default: () => workstation.person.play(workstation.person.roleActions.default as RolePersonActionName<T>),
      walk: () => workstation.person.play(workstation.person.roleActions.walk as RolePersonActionName<T>),
      getVisualAnchorPosition: workstation.person.getVisualAnchorPosition,
      moveTo: workstation.person.moveTo,
      moveVisualAnchorTo: workstation.person.moveVisualAnchorTo,
    },
    screen: {
      play: (...args) => workstation.screen.play(...args),
      clear: async () => workstation.screen.clear(),
    },
    effect: {
      play: (...args) => workstation.effect.play(...args),
      clear: async (actionName?: EffectActionName) => workstation.effect.clear(actionName),
    },
  }
}

export function useOfficeOrchestrator(workstations: WorkstationMap): OfficeOrchestrator {
  async function wait(ms: number): Promise<void> {
    await new Promise((resolve) => window.setTimeout(resolve, ms))
  }

  async function sequence(...steps: OrchestratorStep[]): Promise<void> {
    for (const step of steps) {
      await step()
    }
  }

  async function parallel(...steps: OrchestratorStep[]): Promise<void> {
    await Promise.all(steps.map((step) => step()))
  }

  return {
    workstations,
    workstation: {
      main: createWorkstationActions(workstations.main),
      browser: createWorkstationActions(workstations.browser),
      file: createWorkstationActions(workstations.file),
      search: createWorkstationActions(workstations.search),
      system: createWorkstationActions(workstations.system),
      apk: createWorkstationActions(workstations.apk),
    },
    wait,
    sequence,
    parallel,
  }
}
