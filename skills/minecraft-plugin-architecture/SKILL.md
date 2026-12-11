---
name: minecraft-plugin-architecture
description: On-demand architecture, lifecycle, Paper/Folia/Spigot/Velocity/BungeeCord compatibility, UUID state management, Chest GUI anti-dupe safety, MiniMessage injection defense, dependency packaging, and validation patterns for Minecraft server and proxy plugins. Load when designing, implementing, refactoring, or debugging a server or proxy plugin.
license: MIT
compatibility: opencode
---

# Minecraft Plugin Architecture

Apply these rules whenever building, extending, or debugging any Minecraft server or proxy plugin. Always follow the main prompt's `# Version truth rule` first — verify the exact target platform, `api-version`, and Java toolchain online before writing build files or manifests.

## Non-Negotiable Core Rules

1. **Thin Entry Point Only**: Keep the main plugin class (`JavaPlugin`, `@Plugin` on Velocity, `Plugin` on BungeeCord) as a lifecycle wiring root. Initialize config, storage, and services in strict dependency order *before* registering commands and listeners; in shutdown (`onDisable` / `ProxyShutdownEvent`), cancel tasks, flush pending state, and close pools.
2. **UUID-First Shared State**: Never key long-lived maps or sets by `Player` or `ProxiedPlayer` objects. Key by `UUID`, give each collection one owning service/manager, and clean up on quit, kick, server switch, or disable.
3. **Platform & Threading Discipline**: Match the chosen platform mode:
   - **Paper / Purpur**: Paper APIs, Adventure, async/sync schedulers, `paper-plugin.yml` & Brigadier (`LifecycleEvents.COMMANDS`) when appropriate.
   - **Folia** or **Paper + Folia (dual-compatible)**: NEVER rely on naive `Bukkit.getScheduler()` for world or entity mutations; route through region/entity/global/async schedulers (or a verified wrapper such as FoliaLib) and set `folia-supported: true` only when every code path is region-safe.
   - **Spigot**: Classic Bukkit scheduler and Spigot/Bungee Chat APIs unless Adventure is explicitly included.
   - **Proxies (`Velocity`, `BungeeCord`, `Waterfall`)**: Async network/scheduler model, `velocity-plugin.json` or `bungee.yml`, no Bukkit world/entity assumptions.
4. **Chest GUI & MiniMessage Security**:
   - **GUIs**: Identify menus with a custom `InventoryHolder` (never title strings), default-cancel clicks on the top view, block shift-clicks, `InventoryDragEvent`, number-key swaps, `SWAP_OFFHAND`, `COLLECT_TO_CURSOR`, and lock per-UUID transactions against double-click or close-race dupes.
   - **MiniMessage**: Never concatenate untrusted player input into MiniMessage templates—use `Placeholder.unparsed()`, `escapeTags()`, or `MiniMessage.nonInteractable()` so users cannot inject `<click:run_command:...>` or executable tags.
5. **Ask Before Shading or Compiling**:
   - **Shading**: Ask before shading dependencies into the jar (shading bloats jar size). Offer `libraries` / `PluginLoader` runtime loading or `compileOnly` server-provided deps as lighter alternatives; when shading is chosen, relocate every bundled library package.
   - **Compiling**: Never assume local Gradle/Maven should run—ask whether to compile/test via CLI or leave building/testing to the user's IDE (e.g., IntelliJ IDEA).

## Progressive Reference Guides

Load only the reference file(s) needed for the current task:
- `references/architecture-and-lifecycle.md` — Server (`Paper`, `Folia`, `Paper + Folia`, `Purpur`, `Spigot`) and proxy (`Velocity`, `BungeeCord`/`Waterfall`) wiring, bootstrap/reload/shutdown sequences, and manifest/command setup.
- `references/state-and-shared-patterns.md` — Shared state ownership for any plugin type (economy, clans, quests, claims, shops, combat, or instanced worlds), UUID sessions, phase state machines, and race-safe async persistence.
- `references/gui-and-minimessage.md` — Dupe-proof Chest GUI architecture, transaction locking, and MiniMessage untrusted-input sanitization.
- `references/packaging-and-validation.md` — Shading vs runtime libraries, IDE vs CLI build workflow, single vs multi-version support, config validation, and server test checklists.
