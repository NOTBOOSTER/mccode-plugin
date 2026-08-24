import { define } from "@opencode-ai/plugin/v2/promise"

const PROMPT_MC = await Bun.file(new URL("./prompt/mc.txt", import.meta.url)).text()
const PROMPT_NEW = await Bun.file(new URL("./command/new.txt", import.meta.url)).text()
const PROMPT_MCSTATUS = await Bun.file(new URL("./command/mcstatus.txt", import.meta.url)).text()

export const Plugin = define({
  id: "mccode",
  setup: async (ctx) => {
    await ctx.agent.transform((draft) => {
      draft.update("mc", (agent) => {
        agent.description =
          "Minecraft development specialist (hidden, invoked via /mcnew). Interviews you (platform, version, build tool, dependencies), verifies versions online, plans under plans/, then builds Paper/Spigot/Purpur/Folia plugins, Fabric/NeoForge mods, Skript, Bedrock addons or Discord bots."
        agent.mode = "primary"
        agent.prompt = PROMPT_MC
        agent.hidden = true
      })
    })
    await ctx.command.transform((draft) => {
      draft.remove("new")
      draft.update("mcnew", (cmd) => {
        cmd.description = "Start a new Minecraft project — interviews, verifies versions, then plans and builds"
        cmd.agent = "mc"
        cmd.template = PROMPT_NEW
      })
      draft.update("mcstatus", (cmd) => {
        cmd.description = "Report Minecraft plan progress under plans/"
        cmd.agent = "mc"
        cmd.template = PROMPT_MCSTATUS
      })
    })
  },
})
export default Plugin
