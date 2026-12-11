# Shared State, Sessions & Async Persistence

These patterns apply to **any** plugin—economies, shops, claims, clans, quests, cosmetics, combat tagging, cooldowns, proxies, or instanced worlds.

## 1. UUID-First State Ownership
- Key all player maps and sets by `UUID` (`Map<UUID, PlayerProfile>`), never `Player` or `ProxiedPlayer`.
- Assign one owning manager/service per state structure so reads, writes, and cleanup happen in one place.
- Clean up transient state explicitly:
  - **Join / Disconnect**: `PlayerQuitEvent`, `PlayerKickEvent` (or `DisconnectEvent` on proxies) — cancel per-player tasks, expire transient locks/confirmations, flush dirty persistent data, remove runtime cache entries.
  - **Respawn / World or Server Switch**: reset temporary combat/menu/effect state cleanly on `PlayerDeathEvent`, `PlayerChangedWorldEvent`, or `ServerConnectedEvent` where applicable.
  - **Shutdown**: iterate tracked UUIDs and flush/clear cleanly before closing storage pools.

## 2. Explicit State Machines & Locks
- Model multi-step workflows (trades, auctions, claim edits, clan invites, queue/instance phases, cooldown states) with explicit enums or state objects rather than scattered booleans.
- Guard commands, listeners, and menu actions by validating the player's current state and active lock first.
- Use short-lived per-`UUID` in-flight locks (or atomic compare-and-set state transitions) whenever an async DB call, economy transfer, or inventory transaction is running so rapid clicks or commands cannot trigger duplicate execution.

## 3. Async Persistence Without Join/Quit Races
- **Load on join**: query storage off-thread (`UUID`), then apply results back on the owning main/entity/proxy thread only after checking the player is still online and the session is still active.
- **Guard quick-quit races**: track `loading` state per `UUID`; if a player disconnects before their async load finishes, abort or defer cleanly—never overwrite existing DB rows with blank default data.
- **Save safely**: snapshot an immutable DTO on the owning thread before writing async; on plugin disable, perform a bounded synchronous flush before closing the connection pool.
- **Decouple via custom events**: emit custom domain events for state milestones (e.g., balance changed, clan updated, quest completed) so optional modules or hooks stay loosely coupled.

## 4. Optional Instanced Worlds / Temporary Spaces
If a plugin creates or resets temporary worlds/regions (dungeons, plot previews, instanced zones):
- Keep source templates immutable in a separate template directory.
- Copy templates to unique temporary directories before loading on the owning thread.
- Isolate participants, chat/visibility, and block-change tracking per instance, and always teleport players out, unload without saving (`save = false`), and delete temporary folders on completion or `onDisable`.

