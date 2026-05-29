import type { AgentId } from './index'

type RoleIconFrame = {
  x: number
  y: number
  width: number
  height: number
}

export type AgentRolePosition = {
  x: number
  y: number
}

export type AgentRoleProfile = {
  id: AgentId
  title: string
  subtitle: string
  status: string
  intro: string
  skills: readonly string[]
  position: AgentRolePosition
  deskPosition: AgentRolePosition
  deskVariant: 'boss' | 'app' | 'computer' | 'browser' | 'file' | 'search'
  scarfColor: string
  iconFrame: RoleIconFrame
}

export class BaseAgentRole implements AgentRoleProfile {
  readonly id: AgentId
  readonly title: string
  readonly subtitle: string
  readonly status: string
  readonly intro: string
  readonly skills: readonly string[]
  readonly position: AgentRolePosition
  readonly deskPosition: AgentRolePosition
  readonly deskVariant: AgentRoleProfile['deskVariant']
  readonly scarfColor: string
  readonly iconFrame: RoleIconFrame

  constructor(profile: AgentRoleProfile) {
    this.id = profile.id
    this.title = profile.title
    this.subtitle = profile.subtitle
    this.status = profile.status
    this.intro = profile.intro
    this.skills = profile.skills
    this.position = profile.position
    this.deskPosition = profile.deskPosition
    this.deskVariant = profile.deskVariant
    this.scarfColor = profile.scarfColor
    this.iconFrame = profile.iconFrame
  }
}

class MarvisRole extends BaseAgentRole {
  constructor() {
    super({
      id: 'main',
      title: 'Marvis',
      subtitle: '主 Agent',
      status: '空闲中',
      intro: '我可以理解你的目标，协调不同 Agent 完成任务，并把复杂工作拆成清晰步骤。',
      skills: ['任务规划', '多 Agent 协作', '结果汇总'],
      position: { x: 491, y: 57 },
      deskPosition: { x: 515, y: 66 },
      deskVariant: 'boss',
      scarfColor: '#e51400',
      iconFrame: { x: 238, y: 642, width: 238, height: 277 },
    })
  }
}

class AppAgentRole extends BaseAgentRole {
  constructor() {
    super({
      id: 'apk',
      title: 'APP Agent',
      subtitle: '应用操作专员',
      status: '空闲中',
      intro: '我可以接管应用内操作，完成信息录入、流程执行与跨应用协同。',
      skills: ['应用操作', '流程自动化', '信息处理'],
      position: { x: 842, y: 81 },
      deskPosition: { x: 866, y: 90 },
      deskVariant: 'app',
      scarfColor: '#ffca00',
      iconFrame: { x: 1710, y: 640, width: 242, height: 277 },
    })
  }
}

class ComputerAgentRole extends BaseAgentRole {
  constructor() {
    super({
      id: 'system',
      title: 'Computer Agent',
      subtitle: '电脑控制专家',
      status: '空闲中',
      intro: '我可以控制电脑环境，处理窗口、文件路径、系统操作与本地任务执行。',
      skills: ['电脑控制', '窗口操作', '本地任务执行'],
      position: { x: 491, y: 341 },
      deskPosition: { x: 515, y: 350 },
      deskVariant: 'computer',
      scarfColor: '#69aa66',
      iconFrame: { x: 1348, y: 640, width: 236, height: 277 },
    })
  }
}

class BrowserAgentRole extends BaseAgentRole {
  constructor() {
    super({
      id: 'browser',
      title: 'Browser Agent',
      subtitle: '网页交互专员',
      status: '空闲中',
      intro: '我可以接管网页，进行网页交互与数据抓取，是网感极佳的冲浪达人',
      skills: ['网页数据提取', '网页自动化操作'],
      position: { x: 842, y: 341 },
      deskPosition: { x: 866, y: 350 },
      deskVariant: 'browser',
      scarfColor: '#00bccf',
      iconFrame: { x: 1006, y: 640, width: 247, height: 277 },
    })
  }
}

class FileAgentRole extends BaseAgentRole {
  constructor() {
    super({
      id: 'file',
      title: 'File Agent',
      subtitle: '数字资产管家',
      status: '空闲中',
      intro: '我可以将海量本地文档分类归档批量处理，你的顶级文件整理大师',
      skills: ['文件搜索', '文档问答', '文件格式转换', '数据分析报告生成', 'Office文档编辑'],
      position: { x: 491, y: 641 },
      deskPosition: { x: 515, y: 650 },
      deskVariant: 'file',
      scarfColor: '#6625ff',
      iconFrame: { x: 624, y: 640, width: 254, height: 277 },
    })
  }
}

class SearchAgentRole extends BaseAgentRole {
  constructor() {
    super({
      id: 'search',
      title: 'Search Agent',
      subtitle: '搜索专家',
      status: '空闲中',
      intro: '擅长网络搜索与信息聚合，能快速从公开资源中定位答案并给出关键引用。',
      skills: ['网络搜索', '信息聚合', '资料归纳', '参考引用'],
      position: { x: 842, y: 641 },
      deskPosition: { x: 866, y: 650 },
      deskVariant: 'search',
      scarfColor: '#028cff',
      iconFrame: { x: 2092, y: 640, width: 246, height: 277 },
    })
  }
}

export const agentRoles = [
  new MarvisRole(),
  new AppAgentRole(),
  new ComputerAgentRole(),
  new BrowserAgentRole(),
  new FileAgentRole(),
  new SearchAgentRole(),
] as const satisfies readonly BaseAgentRole[]

export const agentRoleById = Object.fromEntries(
  agentRoles.map((role) => [role.id, role]),
) as Record<AgentId, BaseAgentRole>
