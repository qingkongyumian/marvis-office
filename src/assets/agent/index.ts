
export type AgentId = "main" | "browser" | "file" | "search" | "system" | "apk";
export interface ActionAsset {
  sheetName: string;
  imagePath: string;
  jsonPath: string;
  prefix: string;
}
export const agentActionNames = [
  "cheer_main",
  "cheer1_sub",
  "cheer1_sub_scarf",
  "cheer2_sub",
  "cheer2_sub_scarf",
  "drink_coffee_scarf",
  "fall_down_scarf",
  "fc_coffee",
  "fc_drink_coffee",
  "fc_fall_down",
  "fc_high_press",
  "fc_leaving",
  "fc_pooping-0",
  "fc_pooping-1",
  "fc_screen_playing1",
  "fc_screen_playing2",
  "fc_screen_working_apk_use",
  "fc_screen_working_file_use",
  "fc_screen_working_main",
  "fc_screen_working_search_or_browser_use",
  "fc_screen_working_win_use",
  "fc_sigh",
  "fc_ticket",
  "fc_walking_h",
  "fc_walking_up",
  "leaving_scalf",
  "off_chair",
  "off_chair_scarf",
  "peek",
  "peek_scarf",
  "pooping_scarf",
  "running_treadmill",
  "running_treadmill_scarf",
  "salute",
  "salute_scarf",
  "sleeping",
  "sleeping_scarf",
  "standby",
  "standby_scarf",
  "talking_on_seat",
  "talking_on_seat_scarf",
  "talking_on_stand-0",
  "talking_on_stand-1",
  "talking_on_stand_scarf",
  "walking_h_scarf",
  "walking_up_scarf",
  "working",
  "working_scarf"
] as const;

export type AgentActionName = (typeof agentActionNames)[number];
export type RoleActionSlot = "default" | "work" | "walk";
export type AgentActionGroup =
  | "base"
  | "move"
  | "work"
  | "life"
  | "talk"
  | "emotion"
  | "complete"
  | "scarf";
export type AgentActionLayer = "body" | "screen" | "scarf" | "effect";

export type AgentActionPlaybackOptions = {
  x?: number;
  y?: number;
  alpha?: number;
  rotation?: number;
  angle?: number;
  visible?: boolean;
  animationSpeed?: number;
  loop?: boolean;
  reverse?: boolean;
  scale?: number | { x: number; y: number };
};

export interface AgentSpriteAction extends ActionAsset {
  name: AgentActionName;
}

export interface AgentActionDefinition {
  name: AgentActionName;
  group: AgentActionGroup;
  layer: AgentActionLayer;
  playback?: AgentActionPlaybackOptions;
}

export interface RoleSpriteActions {
  id: AgentId;
  default: AgentActionName;
  work: AgentActionName;
  walk: AgentActionName;
  actions: AgentActionName[];
}

export function createAgentActionAsset(name: AgentActionName): AgentSpriteAction {
  return {
    name,
    sheetName: name,
    imagePath: `agent/${name}@2x.webp`,
    jsonPath: `agent/${name}@2x.webp.json`,
    prefix: name
  };
}

export const agentActions = Object.fromEntries(
  agentActionNames.map((name) => [name, createAgentActionAsset(name)])
) as Record<AgentActionName, AgentSpriteAction>;

export const agentActionGroups = {
  base: ["standby", "working"],
  move: ["fc_walking_h", "fc_walking_up", "off_chair", "fc_leaving", "leaving_scalf"],
  work: [
    "fc_screen_working_main",
    "fc_screen_working_file_use",
    "fc_screen_working_search_or_browser_use",
    "fc_screen_working_win_use",
    "fc_screen_working_apk_use",
    "fc_ticket"
  ],
  life: [
    "fc_screen_playing1",
    "fc_screen_playing2",
    "fc_drink_coffee",
    "fc_coffee",
    "running_treadmill",
    "sleeping",
    "fc_pooping-0",
    "fc_pooping-1"
  ],
  talk: ["talking_on_seat", "talking_on_stand-0", "talking_on_stand-1"],
  emotion: ["peek", "fc_sigh", "fc_high_press", "fc_fall_down", "salute"],
  complete: ["cheer_main", "cheer1_sub", "cheer2_sub"],
  scarf: [
    "standby_scarf",
    "working_scarf",
    "walking_h_scarf",
    "walking_up_scarf",
    "off_chair_scarf",
    "drink_coffee_scarf",
    "running_treadmill_scarf",
    "sleeping_scarf",
    "pooping_scarf",
    "talking_on_seat_scarf",
    "talking_on_stand_scarf",
    "peek_scarf",
    "salute_scarf",
    "cheer1_sub_scarf",
    "cheer2_sub_scarf",
    "fall_down_scarf"
  ]
} as const satisfies Record<AgentActionGroup, readonly AgentActionName[]>;

const agentActionDefinitionOverrides: Partial<Record<AgentActionName, Partial<Omit<AgentActionDefinition, "name" | "group">>>> = {
  working: {
    playback: {
      x: -8
    }
  },
  talking_on_seat: {
    playback: {
      x: -8
    }
  },
  fc_screen_working_main: {
    layer: "screen",
    playback: {
      x: 184,
      y: 15,
      scale: 1.2
    }
  },
  fc_screen_working_file_use: {
    layer: "screen",
    playback: {
      x: 180,
      y: -40,
      scale: 1.28
    }
  },
  fc_screen_working_search_or_browser_use: {
    layer: "screen",
    playback: {
      x: 180,
      y: -40,
      scale: 1.28
    }
  },
  fc_screen_working_win_use: {
    layer: "screen",
    playback: {
      x: 180,
      y: -40,
      scale: 1.28
    }
  },
  fc_screen_working_apk_use: {
    layer: "screen",
    playback: {
      x: 180,
      y: -40,
      scale: 1.28
    }
  },
  fc_screen_playing1: {
    layer: "screen",
    playback: {
      x: 180,
      y: -40,
      scale: 1.28
    }
  },
  fc_screen_playing2: {
    layer: "screen",
    playback: {
      x: 180,
      y: -40,
      scale: 1.28
    }
  },
  fc_ticket: {
    layer: "effect"
  }
};

function getAgentActionGroup(name: AgentActionName): AgentActionGroup {
  const groupEntry = Object.entries(agentActionGroups).find(([, actions]) => {
    return (actions as readonly AgentActionName[]).includes(name);
  }) as [AgentActionGroup, readonly AgentActionName[]] | undefined;

  if (!groupEntry) {
    throw new Error(`Missing agent action group: ${name}`);
  }

  return groupEntry[0];
}

function getDefaultAgentActionLayer(name: AgentActionName): AgentActionLayer {
  if (name.includes("_scarf")) {
    return "scarf";
  }

  if (name.startsWith("fc_screen_")) {
    return "screen";
  }

  return "body";
}

function createAgentActionDefinition(name: AgentActionName): AgentActionDefinition {
  const group = getAgentActionGroup(name);
  const override = agentActionDefinitionOverrides[name];

  return {
    name,
    group,
    layer: override?.layer ?? getDefaultAgentActionLayer(name),
    playback: override?.playback
  };
}

export const agentActionDefinitions = Object.fromEntries(
  agentActionNames.map((name) => [name, createAgentActionDefinition(name)])
) as Record<AgentActionName, AgentActionDefinition>;

const sharedLifeActions = [
  "fc_screen_playing1",
  "fc_screen_playing2",
  "fc_drink_coffee",
  "running_treadmill",
  "sleeping",
  "fc_pooping-0",
  "fc_pooping-1",
  "talking_on_seat",
  "talking_on_stand-0",
  "talking_on_stand-1",
  "off_chair",
  "peek", "fc_sigh", "fc_high_press", "fc_fall_down", "salute"
] as const satisfies readonly AgentActionName[];

export const roleSpriteActions = {
  main: {
    id: "main",
    default: "standby",
    work: "fc_screen_working_main",
    walk: "fc_walking_h",
    actions: [
      "standby",
      "working",
      "fc_screen_working_main",
      "fc_walking_h",
      "fc_walking_up",
      ...sharedLifeActions,
      "cheer_main",
      "fc_leaving"
    ]
  },
  browser: {
    id: "browser",
    default: "fc_walking_h",
    work: "fc_screen_working_search_or_browser_use",
    walk: "fc_walking_h",
    actions: [
      "standby",
      "working",
      "fc_screen_working_search_or_browser_use",
      "fc_screen_playing1",
      "fc_screen_playing2",
      "fc_walking_h",
      "fc_walking_up",
      ...sharedLifeActions,
      "cheer1_sub",
      "cheer2_sub"
    ]
  },
  file: {
    id: "file",
    default: "standby",
    work: "fc_screen_working_file_use",
    walk: "fc_walking_h",
    actions: [
      "standby",
      "working",
      "fc_screen_working_file_use",
      "fc_walking_h",
      "fc_walking_up",
      ...sharedLifeActions,
      "cheer1_sub",
      "cheer2_sub"
    ]
  },
  search: {
    id: "search",
    default: "standby",
    work: "fc_screen_working_search_or_browser_use",
    walk: "fc_walking_h",
    actions: [
      "standby",
      "working",
      "fc_screen_working_search_or_browser_use",
      "fc_walking_h",
      "fc_walking_up",
      "peek",
      "fc_sigh",
      ...sharedLifeActions,
      "cheer1_sub",
      "cheer2_sub"
    ]
  },
  system: {
    id: "system",
    default: "standby",
    work: "fc_screen_working_win_use",
    walk: "fc_walking_h",
    actions: [
      "standby",
      "working",
      "fc_screen_working_win_use",
      "fc_walking_h",
      "fc_walking_up",
      "fc_high_press",
      "fc_fall_down",
      ...sharedLifeActions,
      "cheer1_sub",
      "cheer2_sub",
      "fc_leaving"
    ]
  },
  apk: {
    id: "apk",
    default: "standby",
    work: "fc_screen_working_apk_use",
    walk: "fc_walking_h",
    actions: [
      "standby",
      "working",
      "fc_screen_working_apk_use",
      "fc_walking_h",
      "fc_walking_up",
      ...sharedLifeActions,
      "cheer1_sub",
      "cheer2_sub"
    ]
  }
} as const satisfies Record<AgentId, RoleSpriteActions>;

export function getAgentActionAsset(name: AgentActionName): AgentSpriteAction {
  return agentActions[name];
}

export function getAgentActionDefinition(name: AgentActionName): AgentActionDefinition {
  return agentActionDefinitions[name];
}

export function getRoleActionName(role: AgentId, slot: RoleActionSlot): AgentActionName {
  return roleSpriteActions[role][slot];
}

export function getRoleActionAsset(role: AgentId, slot: RoleActionSlot): AgentSpriteAction {
  return getAgentActionAsset(getRoleActionName(role, slot));
}
