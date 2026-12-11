import { define, type Plugin as PromisePlugin } from "@opencode-ai/plugin/v2/promise"
import {
  PLUGIN_ID,
  PROMISE_AGENT_DESCRIPTION,
  loadPluginAssets,
  registerV2Commands,
  registerV2Skills,
} from "./assets.js"

const assets = await loadPluginAssets()

export const Plugin: PromisePlugin = define({
  id: PLUGIN_ID,
  setup: async (ctx) => {
    await ctx.agent.transform((draft) => {
      draft.update("mc", (agent) => {
        agent.description = PROMISE_AGENT_DESCRIPTION
        agent.mode = "primary"
        agent.system = assets.promptMc
        agent.hidden = true
      })
    })
    await ctx.command.transform((draft) => {
      registerV2Commands(draft, "mc", assets)
    })
    await ctx.skill.transform((draft) => {
      registerV2Skills(draft, assets)
    })
  },
})

export default Plugin
