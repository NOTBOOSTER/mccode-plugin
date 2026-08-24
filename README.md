# mccode-plugin — Minecraft development for opencode

Minecraft-first [opencode](https://github.com/anomalyco/opencode) plugin. Adds a **`minecraft` agent** and `/mcnew` + `/mcstatus` commands. Interviews you (edition → platform → verified version → build tool → deps like Vault/PlaceholderAPI), verifies every version online, writes `plans/<feature>/README.md` before code, then builds **Paper/Spigot/Purpur/Folia** plugins, **Fabric/NeoForge** mods, **Skript**, **Bedrock** addons and **Discord bots**.

Built on top of [anomalyco/opencode](https://github.com/anomalyco/opencode). Not affiliated with the OpenCode team.

## Quick install — works even if you don't have opencode

### Option 1: One-liner (recommended)

```bash
# install opencode + plugin in one go
npm i -g opencode-ai mccode-plugin

# register plugin globally (creates ~/.config/opencode/opencode.json if needed)
mkdir -p ~/.config/opencode 2>/dev/null || mkdir "%APPDATA%\opencode" 2>nul
# then add to config - easiest: edit ~/.config/opencode/opencode.json:
# { "plugin": ["mccode-plugin"] }
```

Or let opencode do it for you (after `npm i -g opencode-ai`):

```bash
opencode plugin add mccode-plugin
# or
opencode plugin install mccode-plugin
```

### Option 2: opencode plugin install (if you already have opencode)

```bash
opencode plugin install mccode-plugin
```

### Option 3: Local dev (no publish needed)

```jsonc
// opencode.jsonc at project root or ~/.config/opencode/opencode.jsonc
{
  "plugin": ["file://C:/path/to/mccode-plugin"]
}
```

> **Requirements:** `opencode >=1.18.0`, `Node >=22` or `Bun >=1.4`, `effect >=3.0.0` (peer). Java 21 for modern Minecraft targets.

## Usage

- `opencode` → `Tab` shows `minecraft`, `build`, `plan` (`minecraft` is the Minecraft specialist)
- **New project:** `/mcnew make a shop plugin with Vault` — full intake flow via `minecraft` agent, then plans and builds
- **Existing plugin:** `Tab` → select `minecraft` → just chat: `add a /heal command` or `fix dupe in GUI` — it detects `plugin.yml`/`build.gradle`/`pom.xml` and skips intake
- **Status:** `/mcstatus` — reads `plans/**/README.md` and reports progress

Stock `build`/`plan` remain for Tab switching. `minecraft` mode is `all` (selectable, not primary).

## What it does

- Verifies **every** version online before using it (Paper docs, Hangar, Fabric, NeoForge, Spigot Javadocs, Modrinth, PlaceholderAPI wiki, JitPack for Vault, discord.js docs, JDA javadocs)
- Records `version + source URL` in `plans/<feature>/README.md`
- Writes `messages.yml` (MiniMessage), commented `config.yml` with `config-version`, correct `plugin.yml` `api-version`, Java toolchain pinning
- Risk pass for GUIs (dupe vectors), threading (main-thread only), events, Folia, Discord tokens, Skript load order

## What's inside

- `src/prompt/mc.txt` — 52-line harness (intake, version-truth, risk pass, plans contract, `messages.yml`/`config.yml` standards)
- `src/command/new.txt` — `$ARGUMENTS` template for `/mcnew`
- `src/command/mcstatus.txt` — reports `plans/` progress
- `src/index.ts` — `define({id:"mccode", effect: ctx.agent.transform + ctx.command.transform})` v2/effect + legacy `server` fallback for `opencode <1.18` + `src/promise.ts`

## Development

```bash
cd mccode-plugin
# link locally
npm link
# or use file:// in opencode.jsonc for live reload
```

No build step — `src/index.ts` is imported directly via `exports` + `main`.

## Publish (maintainer)

```bash
cd mccode-plugin
npm publish --access public
# users then: opencode plugin install mccode-plugin  or  npm i -g mccode-plugin
```

## License

MIT — see [LICENSE](LICENSE)
