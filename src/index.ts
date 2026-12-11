import type { Config, Plugin as LegacyPlugin } from "@opencode-ai/plugin"
import { define, type Plugin as EffectPlugin } from "@opencode-ai/plugin/v2/effect"
import { Effect } from "effect"
import {
  AGENT_DESCRIPTION,
  COMMAND_NEW_DESCRIPTION,
  COMMAND_STATUS_DESCRIPTION,
  PLUGIN_ID,
  loadPluginAssets,
  registerV2Commands,
  registerV2Skills,
} from "./assets.js"

type LegacyConfig = Config & {
  skills?: {
    paths?: string[]
    urls?: string[]
  }
}

type HybridPlugin = EffectPlugin & {
  readonly server: LegacyPlugin
}

const effectPlugin = define({
  id: PLUGIN_ID,
  effect: (ctx) =>
    Effect.gen(function* () {
      const assets = yield* Effect.promise(() => loadPluginAssets())
      yield* ctx.agent.transform((draft) => {
        draft.update("minecraft", (agent) => {
          agent.description = AGENT_DESCRIPTION
          agent.mode = "all"
          agent.system = assets.promptMc
          agent.hidden = false
        })
      })
      yield* ctx.command.transform((draft) => {
        registerV2Commands(draft, "minecraft", assets)
      })
      yield* ctx.skill.transform((draft) => {
        registerV2Skills(draft, assets)
      })
    }),
})

const serverPlugin: LegacyPlugin = async () => {
  const assets = await loadPluginAssets()
  return {
    config: async (config: LegacyConfig) => {
      if (!config.agent) config.agent = {}
      config.agent["minecraft"] = {
        description: AGENT_DESCRIPTION,
        mode: "all",
        prompt: assets.promptMc,
        hidden: false,
      }
      if (!config.command) config.command = {}
      delete config.command["new"]
      config.command["mcnew"] = {
        description: COMMAND_NEW_DESCRIPTION,
        agent: "minecraft",
        template: assets.promptNew,
      }
      config.command["mcstatus"] = {
        description: COMMAND_STATUS_DESCRIPTION,
        agent: "minecraft",
        template: assets.promptMcStatus,
      }
      if (!config.skills) config.skills = {}
      if (!config.skills.paths) config.skills.paths = []
      if (!config.skills.paths.includes(assets.skillsDir)) {
        config.skills.paths.push(assets.skillsDir)
      }
    },
  }
}

export const Plugin: HybridPlugin = Object.assign(effectPlugin, { server: serverPlugin })
export default Plugin
