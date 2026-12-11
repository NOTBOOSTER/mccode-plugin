import { readFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"
import type { CommandDraft, SkillDraft } from "@opencode-ai/plugin/v2/promise"

export const PLUGIN_ID = "mccode"

export const AGENT_DESCRIPTION =
  "Minecraft development plugin — Tab to select minecraft. Interviews you (platform mode, version support, build tool, dependencies), verifies versions online, plans under plans/, then builds Paper/Folia/Spigot/Purpur plugins, Fabric/NeoForge mods, Skript, Bedrock addons or Discord bots."

export const PROMISE_AGENT_DESCRIPTION =
  "Minecraft development specialist (hidden, invoked via /mcnew). Interviews you (platform mode, version support, build tool, dependencies), verifies versions online, plans under plans/, then builds Paper/Folia/Spigot/Purpur plugins, Fabric/NeoForge mods, Skript, Bedrock addons or Discord bots."

export const COMMAND_NEW_DESCRIPTION =
  "Start a new Minecraft project — interviews, verifies versions, then plans and builds"

export const COMMAND_STATUS_DESCRIPTION = "Report Minecraft plan progress under plans/"

export interface PluginAssets {
  readonly promptMc: string
  readonly promptNew: string
  readonly promptMcStatus: string
  readonly skillsDir: string
}

export async function loadPluginAssets(): Promise<PluginAssets> {
  const [promptMc, promptNew, promptMcStatus] = await Promise.all([
    readFile(new URL("./prompt/mc.txt", import.meta.url), "utf8"),
    readFile(new URL("./command/new.txt", import.meta.url), "utf8"),
    readFile(new URL("./command/mcstatus.txt", import.meta.url), "utf8"),
  ])
  return {
    promptMc,
    promptNew,
    promptMcStatus,
    skillsDir: fileURLToPath(new URL("../skills", import.meta.url)),
  }
}

export function registerV2Commands(
  draft: CommandDraft,
  agentName: string,
  assets: PluginAssets,
): void {
  draft.remove("new")
  draft.update("mcnew", (cmd) => {
    cmd.description = COMMAND_NEW_DESCRIPTION
    cmd.agent = agentName
    cmd.template = assets.promptNew
  })
  draft.update("mcstatus", (cmd) => {
    cmd.description = COMMAND_STATUS_DESCRIPTION
    cmd.agent = agentName
    cmd.template = assets.promptMcStatus
  })
}

export function registerV2Skills(draft: SkillDraft, assets: PluginAssets): void {
  const exists = draft
    .list()
    .some((source) => source.type === "directory" && source.path === assets.skillsDir)
  if (!exists) {
    draft.source({ type: "directory", path: assets.skillsDir })
  }
}
