# Architecture & Lifecycle Patterns (Servers & Proxies)

## 1. Domain Package Layout
Keep code modular instead of placing business logic in the main plugin class or giant listeners:
- `bootstrap` / main class: startup wiring and shutdown teardown only.
- `config`: typed config/message wrappers, schema validation, reload coordination.
- `storage`: connection pools, repositories, serializers (no main-thread blocking or world/entity calls).
- `state` / `session`: UUID-keyed player data caches, cooldowns, locks, and shared state machines.
- `feature` modules (e.g., `economy`, `claims`, `clans`, `shop`, `gui`, `chat`, `routing`): focused services + thin listeners.
- `command`: thin command/tab-complete or Brigadier adapters delegating directly to services.

## 2. Strict Bootstrap, Reload & Shutdown Sequence
Wire startup in dependency order:
1. Load/validate `config.yml` and `messages.yml` (or proxy equivalents).
2. Initialize storage/database pools (fail fast and disable cleanly if critical storage fails).
3. Construct core services/managers (`SessionManager`, `EconomyService`, etc.).
4. Register optional external hooks (`Vault`, `PlaceholderAPI`, `LuckPerms`, etc.) only after confirming the target plugin is enabled and following its documented hook timing.
5. Register commands, tab completers / Brigadier trees, and event listeners last.

On **reload**:
- Re-parse configs into validated objects, refresh caches, and reschedule plugin-owned tasks cleanly—never register duplicate listeners or leave orphaned tasks behind.

On **shutdown** (`onDisable` / `ProxyShutdownEvent`):
- Cancel active tasks, flush dirty state/transactions synchronously with a bounded timeout, release any temporary runtime resources/worlds, close DB pools, and clear in-memory maps.

## 3. Server & Proxy Platform Modes

### Paper Only / Purpur
- Use Paper APIs, Adventure `Component`, and `NamespacedKey` PDC.
- Consider `paper-plugin.yml` (bootstrapper/loader/classloading isolation) and Paper Brigadier (`LifecycleEvents.COMMANDS`) when targeting modern Paper; keep `plugin.yml` if classic Bukkit compatibility is preferred.

### Folia Only vs Paper + Folia (Dual-Compatible)
- **Folia only**: Every world/block/chunk/entity operation must execute on the owning `RegionScheduler` or `EntityScheduler` thread; global state uses `GlobalRegionScheduler`; I/O uses `AsyncScheduler`.
- **Paper + Folia (dual-compatible)**: Abstract scheduling behind a small `TaskScheduler` adapter (or use a verified compatibility library like FoliaLib) that dispatches to Folia's region/entity/global/async schedulers when present and falls back to Paper/Bukkit schedulers on Paper. Avoid shared unsynchronized mutable state across regions.
- Only set `folia-supported: true` in `plugin.yml`/`paper-plugin.yml` when every listener, task, and dependency hook has been verified region-safe.

### Spigot
- Classic `plugin.yml`, `BukkitScheduler`, and `org.bukkit.command.CommandExecutor` / `TabCompleter`.
- Do not call Paper-only APIs or assume native Adventure without explicitly including an Adventure platform adapter (and confirming shading vs runtime loading with the user).

### Proxies (`Velocity`, `BungeeCord`, `Waterfall`)
- **Velocity**: Annotated `@Plugin` class with `@Subscribe` on `ProxyInitializeEvent` / `ProxyShutdownEvent`, `velocity-plugin.json`, Guice injection (`ProxyServer`, `Logger`, `@DataDirectory`), native Adventure `Component`, and `proxy.getScheduler().buildTask(...)`. No Bukkit world/inventory/entity APIs exist on proxies.
- **BungeeCord / Waterfall**: `bungee.yml`, `net.md_5.bungee.api.plugin.Plugin`, `ProxyServer.getInstance().getScheduler()`, `ProxiedPlayer`, and Bungee Chat `BaseComponent` (or Adventure Bungee platform if included).
- Keep cross-server state synchronized via database/Redis or plugin messaging channels (`PluginMessageEvent`) with strict server-side validation—never trust client-forged plugin message payloads.
